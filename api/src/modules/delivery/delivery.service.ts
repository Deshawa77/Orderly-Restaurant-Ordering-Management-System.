import { Types, type QueryFilter, type UpdateQuery } from "mongoose";
import { Delivery, ACTIVE_DELIVERY_STATUSES } from "../../models/delivery.model.js";
import type { DeliveryStatus, ICoordinates, IDelivery } from "../../models/delivery.model.js";
import { Order } from "../../models/orders.model.js";
import type { IOrder } from "../../models/orders.model.js";
import { User } from "../../models/users.model.js";
import { update_order_status } from "../orders/orders.service.js";
import { get_restaurant_location } from "./delivery.config.js";
import { get_route } from "./maps.service.js";
import { emit_delivery_updated, emit_delivery_removed, emit_rider_location } from "./delivery.socket.js";
import type { GetDeliveriesInput } from "./delivery.validation.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { ConflictError } from "../../errors/ConflictError.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";

// A new route is requested at most this often for each delivery, because the
// free routing server must not be overloaded.
const ROUTE_REFRESH_INTERVAL = 60 * 1000; //milliseconds

const OPEN_STATUSES: DeliveryStatus[] = ["PENDING", ...ACTIVE_DELIVERY_STATUSES];

const delivery_details = [
  { path: "order", select: "items total_amount status notes" },
  { path: "customer", select: "name" },
  { path: "rider", select: "name profile_picture" },
];

// Limits a customer or a rider to their own deliveries. Empty for staff.
export interface DeliveryOwner {
  customer?: string;
  rider?: string;
}


export async function create_delivery(
  order_id: string,
  location: ICoordinates,
  customer_id?: string
) {
  const filter: QueryFilter<IOrder> = { _id: new Types.ObjectId(order_id) };

  // Customers can only request a delivery for their own order.
  if (customer_id) {
    filter.user = new Types.ObjectId(customer_id);
  }

  const order = await Order.findOne(filter);

  if (!order) {
    throw new CustomNotFoundError("Order not found");
  }

  if (order.order_type !== "DELIVERY" || !order.delivery_address) {
    throw new BadRequestError("This is not a delivery order");
  }

  if (!["PENDING", "CONFIRMED", "PREPARING", "READY"].includes(order.status)) {
    throw new BadRequestError(
      `Cannot create a delivery for an order that is ${order.status}`
    );
  }

  if (await Delivery.exists({ order: order._id })) {
    throw new ConflictError("This order already has a delivery");
  }

  const { address, city, postal_code } = order.delivery_address;
  const full_address = [address, city, postal_code].filter(Boolean).join(", ");

  const pickup = get_restaurant_location();
  const route = await get_route(pickup, location);

  const delivery = new Delivery({
    order: order._id,
    customer: order.user,
    status: "PENDING",
    pickup,
    dropoff: { address: full_address, ...location },
    route: { ...route, destination: "CUSTOMER", updated_at: new Date() },
  });

  try {
    await delivery.save();
  } catch (err) {
    if (is_duplicate_key_error(err)) {
      throw new ConflictError("This order already has a delivery");
    }

    throw err;
  }

  await delivery.populate(delivery_details);
  emit_delivery_updated(delivery);

  return delivery;
}


export async function get_deliveries(
  filters: GetDeliveriesInput,
  rider_id?: string
) {
  const { page, limit, status, sort_order } = filters;

  const filter: QueryFilter<IDelivery> = {};

  // Restrict riders to their own deliveries.
  if (rider_id) {
    filter.rider = new Types.ObjectId(rider_id);
  }

  await sync_with_orders(filter);

  if (status) {
    filter.status = status;
  }

  const [deliveries, total_deliveries] = await Promise.all([
    Delivery.find(filter)
      .populate(delivery_details)
      .sort({ createdAt: sort_order === "asc" ? 1 : -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),

    Delivery.countDocuments(filter),
  ]);

  const total_pages = Math.ceil(total_deliveries / limit);

  return {
    deliveries,
    pagination: {
      current_page: page,
      limit,
      total_deliveries,
      total_pages,
      has_next_page: page < total_pages,
      has_previous_page: page > 1,
    },
  };
}


export async function get_delivery(
  target: { _id: string } | { order: string },
  owner: DeliveryOwner
) {
  const filter: QueryFilter<IDelivery> = { ...target, ...owner };

  await sync_with_orders(filter);

  const delivery = await Delivery.findOne(filter).populate(delivery_details);

  if (!delivery) {
    throw new CustomNotFoundError("Delivery not found");
  }

  return delivery;
}


// Deliveries a rider can accept, oldest first. The customer's name stays
// hidden until a rider has taken the delivery.
export async function get_available_deliveries() {
  await sync_with_orders({ status: "PENDING" });

  const deliveries = await Delivery.find({ status: "PENDING" })
    .select("-customer")
    .populate<{ order: Pick<IOrder, "_id" | "items" | "status"> | null }>(
      "order",
      "items status"
    )
    .sort({ createdAt: 1 });

  // The restaurant has to confirm an order before a rider is needed.
  return deliveries.filter(
    (delivery) => delivery.order && delivery.order.status !== "PENDING"
  );
}


export async function get_available_riders() {
  await sync_with_orders();

  const busy_riders = await Delivery.distinct("rider", {
    status: { $in: ACTIVE_DELIVERY_STATUSES },
  });

  return await User.find({
    role: "RIDER",
    is_active: true,
    _id: { $nin: busy_riders },
  })
    .select("name profile_picture")
    .sort({ name: 1 });
}


// Staff choose a rider, and can change the rider until the food is picked up.
export async function assign_rider(delivery_id: string, rider_id: string) {
  return await set_rider(delivery_id, rider_id, ["PENDING", "ASSIGNED"]);
}

// A rider takes a delivery that nobody has yet.
export async function accept_delivery(delivery_id: string, rider_id: string) {
  return await set_rider(delivery_id, rider_id, ["PENDING"]);
}

async function set_rider(
  delivery_id: string,
  rider_id: string,
  allowed_statuses: DeliveryStatus[]
) {
  const rider = await User.findOne({ _id: rider_id, role: "RIDER" });

  if (!rider) {
    throw new CustomNotFoundError("Rider not found");
  }

  if (!rider.is_active) {
    throw new BadRequestError("This rider's account is inactive");
  }

  await sync_with_orders({ _id: delivery_id });

  const current = await Delivery.findById(delivery_id).populate<{
    order: Pick<IOrder, "status"> | null;
  }>("order", "status");

  if (!current) {
    throw new CustomNotFoundError("Delivery not found");
  }

  if (!allowed_statuses.includes(current.status)) {
    throw new ConflictError(
      `A rider cannot be assigned to a delivery that is ${current.status}`
    );
  }

  if (!current.order || current.order.status === "PENDING") {
    throw new BadRequestError("The restaurant has not confirmed this order yet");
  }

  const previous_rider = current.rider?.toString();

  if (previous_rider === rider_id) {
    throw new BadRequestError("This rider already has this delivery");
  }

  const update: UpdateQuery<IDelivery> = {
    $set: { rider: rider._id, status: "ASSIGNED", assigned_at: new Date() },
  };

  // Do not show the old rider's position for the new rider.
  if (previous_rider) {
    update.$unset = { rider_location: 1, route: 1 };
  }

  let delivery;

  try {
    // Matching the status and rider read above means that when two riders
    // accept at the same moment, only the first one succeeds.
    delivery = await Delivery.findOneAndUpdate(
      {
        _id: current._id,
        status: current.status,
        rider: current.rider ?? null,
      },
      update,
      { returnDocument: "after" }
    ).populate(delivery_details);
  } catch (err) {
    if (is_duplicate_key_error(err)) {
      throw new ConflictError("This rider already has an active delivery");
    }

    throw err;
  }

  if (!delivery) {
    throw new ConflictError("This delivery was just taken by another rider");
  }

  if (previous_rider) {
    emit_delivery_removed(previous_rider, delivery_id);
  }

  emit_delivery_updated(delivery);

  return delivery;
}


// Define the permitted steps and the order status that goes with each one.
const rider_steps = {
  PICKED_UP: { from: "ASSIGNED", order_status: "OUT_FOR_DELIVERY" },
  DELIVERED: { from: "PICKED_UP", order_status: "DELIVERED" },
} as const;


export async function update_delivery_status(
  delivery_id: string,
  rider_id: string,
  new_status: keyof typeof rider_steps
) {
  const { from, order_status } = rider_steps[new_status];

  const current = await get_delivery({ _id: delivery_id }, { rider: rider_id });

  if (current.status !== from) {
    throw new BadRequestError(
      `Cannot change delivery status from ${current.status} to ${new_status}`
    );
  }

  // The order is updated first, using the orders module's own rules, so food
  // that is not READY cannot be picked up. If the next step fails, the rider
  // can simply try again because the order is only changed when needed.
  const order = await Order.findById(current.order._id).select("status");

  if (order?.status !== order_status) {
    await update_order_status(current.order._id.toString(), order_status);
  }

  if (new_status === "DELIVERED") {
    await close_delivery(current._id, "DELIVERED");
  } else {
    const route = await get_route(
      current.rider_location ?? current.pickup,
      current.dropoff
    );

    const now = new Date();

    const delivery = await Delivery.findOneAndUpdate(
      { _id: current._id, rider: rider_id, status: from },
      {
        $set: {
          status: new_status,
          picked_up_at: now,
          route: { ...route, destination: "CUSTOMER", updated_at: now },
        },
      },
      { returnDocument: "after" }
    ).populate(delivery_details);

    if (delivery) {
      emit_delivery_updated(delivery);
    }
  }

  return await get_delivery({ _id: delivery_id }, { rider: rider_id });
}


export async function update_rider_location(
  delivery_id: string,
  rider_id: string,
  location: ICoordinates
) {
  const filter = { _id: delivery_id, rider: rider_id };

  await sync_with_orders(filter);

  const delivery = await Delivery.findOneAndUpdate(
    { ...filter, status: { $in: ACTIVE_DELIVERY_STATUSES } },
    { $set: { rider_location: { ...location, updated_at: new Date() } } },
    { returnDocument: "after" }
  ).populate(delivery_details);

  if (!delivery) {
    throw new CustomNotFoundError("Active delivery not found");
  }

  // Move the rider on the map straight away, then update the route if needed.
  emit_rider_location(delivery);

  return (await refresh_route(delivery, location)) ?? delivery;
}


// Before pickup the route leads to the restaurant, afterwards to the customer.
async function refresh_route(delivery: IDelivery, location: ICoordinates) {
  const destination =
    delivery.status === "ASSIGNED" ? "RESTAURANT" : "CUSTOMER";

  const is_recent =
    delivery.route?.destination === destination &&
    Date.now() - delivery.route.updated_at.getTime() < ROUTE_REFRESH_INTERVAL;

  if (is_recent) {
    return null;
  }

  const route = await get_route(
    location,
    destination === "RESTAURANT" ? delivery.pickup : delivery.dropoff
  );

  // The status and rider are matched again because they may have changed
  // while waiting for the routing server.
  const updated = await Delivery.findOneAndUpdate(
    { _id: delivery._id, rider: delivery.rider?._id, status: delivery.status },
    { $set: { route: { ...route, destination, updated_at: new Date() } } },
    { returnDocument: "after" }
  ).populate(delivery_details);

  if (updated) {
    emit_delivery_updated(updated);
  }

  return updated;
}


// Orders can also be cancelled or completed through the orders module. This
// closes the deliveries of those orders so riders do not stay busy with them.
async function sync_with_orders(filter: QueryFilter<IDelivery> = {}) {
  const open_deliveries = await Delivery.find({
    $and: [filter, { status: { $in: OPEN_STATUSES } }],
  }).select("order");

  if (open_deliveries.length === 0) {
    return;
  }

  const finished_orders = await Order.find({
    _id: { $in: open_deliveries.map((delivery) => delivery.order) },
    status: { $in: ["DELIVERED", "CANCELLED"] },
  }).select("status");

  for (const order of finished_orders) {
    const delivery = open_deliveries.find((item) =>
      item.order.equals(order._id)
    );

    if (delivery) {
      await close_delivery(
        delivery._id,
        order.status === "DELIVERED" ? "DELIVERED" : "CANCELLED"
      );
    }
  }
}


// The rider's location and the route are removed because nobody needs to
// follow the rider once the delivery is over.
async function close_delivery(
  delivery_id: Types.ObjectId,
  status: "DELIVERED" | "CANCELLED"
) {
  const closed_at =
    status === "DELIVERED"
      ? { delivered_at: new Date() }
      : { cancelled_at: new Date() };

  const delivery = await Delivery.findOneAndUpdate(
    { _id: delivery_id, status: { $in: OPEN_STATUSES } },
    {
      $set: { status, ...closed_at },
      $unset: { rider_location: 1, route: 1 },
    },
    { returnDocument: "after" }
  ).populate(delivery_details);

  if (delivery) {
    emit_delivery_updated(delivery);
  }
}


function is_duplicate_key_error(err: unknown) {
  return err instanceof Error && "code" in err && err.code === 11000;
}
