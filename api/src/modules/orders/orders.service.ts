import { Types, type QueryFilter, type SortOrder } from "mongoose";
import { Order } from "../../models/orders.model.js";
import type { IOrder, OrderStatus } from "../../models/orders.model.js";
import { User } from "../../models/users.model.js";
import { Menu } from "../../models/menu.model.js";
import { Category } from "../../models/categories.model.js";
import type { CreateOrderInput, GetOrdersInput } from "./orders.validation.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";
import { BadRequestError } from "../../errors/BadRequestError.js";


export async function create_order(
  user_id: string,
  order_info: CreateOrderInput
) {
  const user = await User.findById(user_id);

  if (!user) {
    throw new CustomNotFoundError("User not found");
  }

  if (!user.is_active) {
    throw new BadRequestError("Inactive users cannot place orders");
  }

  // Combine duplicate menu items into one quantity.
  const item_quantities = new Map<string, number>();

  for (const item of order_info.items) {
    const current_quantity =
      item_quantities.get(item.menu_item) ?? 0;

    item_quantities.set(
      item.menu_item,
      current_quantity + item.quantity
    );
  }

  const menu_item_ids = [...item_quantities.keys()].map(
    (id) => new Types.ObjectId(id)
  );

  const menu_items = await Menu.find({
    _id: { $in: menu_item_ids },
  });

  if (menu_items.length !== menu_item_ids.length) {
    throw new CustomNotFoundError(
      "One or more menu items could not be found"
    );
  }

  // Ensure all requested items are available.
  for (const item of menu_items) {
    if (!item.is_available) {
      throw new BadRequestError(
        `${item.name} is currently unavailable`
      );
    }
  }

  // Ensure the categories associated with the items are active.
  const category_ids = [
    ...new Set(
      menu_items.map((item) => item.category.toString())
    ),
  ];

  const active_categories = await Category.find({
    _id: { $in: category_ids },
    is_active: true,
  }).select("_id");

  if (active_categories.length !== category_ids.length) {
    throw new BadRequestError(
      "One or more menu items belong to an inactive category"
    );
  }

  // Preserve the order in which the customer submitted the items.
  const menu_item_map = new Map(
    menu_items.map((item) => [
      item._id.toString(),
      item,
    ])
  );

  const order_items = [...item_quantities.entries()].map(
    ([menu_item_id, quantity]) => {
      const menu_item = menu_item_map.get(menu_item_id);

      if (!menu_item) {
        throw new CustomNotFoundError("Menu item not found");
      }

      const subtotal = Number(
        (menu_item.price * quantity).toFixed(2)
      );

      return {
        menu_item: menu_item._id,
        name: menu_item.name,
        price: menu_item.price,
        quantity,
        subtotal,
      };
    }
  );

  const total_amount = Number(
    order_items
      .reduce((total, item) => total + item.subtotal, 0)
      .toFixed(2)
  );

  const order = new Order({
    user: new Types.ObjectId(user_id),
    items: order_items,
    total_amount,
    order_type: order_info.order_type,
    delivery_address: order_info.delivery_address,
    notes: order_info.notes,
    status: "PENDING",
  });

  await order.save();

  return order;
}


export async function get_orders(
  user_id: string | undefined,
  filters: GetOrdersInput
) {
  const {
    page,
    limit,
    status,
    start_date,
    end_date,
    search,
    sort_by,
    sort_order,
  } = filters;

  const filter: QueryFilter<IOrder> = {};

  // Restrict customers to their own order history.
  if (user_id) {
    filter.user = new Types.ObjectId(user_id);
  }

  // Filter by order status.
  if (status) {
    filter.status = status;
  }

  // Filter by creation date.
  if (start_date || end_date) {
    const created_at_filter: {
      $gte?: Date;
      $lt?: Date;
    } = {};

    if (start_date) {
      created_at_filter.$gte = new Date(
        `${start_date}T00:00:00.000Z`
      );
    }

    if (end_date) {
      const end_date_exclusive = new Date(
        `${end_date}T00:00:00.000Z`
      );

      end_date_exclusive.setUTCDate(
        end_date_exclusive.getUTCDate() + 1
      );

      created_at_filter.$lt = end_date_exclusive;
    }

    filter.createdAt = created_at_filter;
  }

  // Search by exact order ID.
  if (search) {
    if (!Types.ObjectId.isValid(search)) {
      throw new BadRequestError("Invalid order ID search");
    }

    filter._id = new Types.ObjectId(search);
  }

  // Pagination.
  const skip = (page - 1) * limit;

  // Sorting.
  const sort_options: Record<string, SortOrder> = {
    [sort_by]: sort_order === "asc" ? 1 : -1,
    _id: -1,
  };

  const [orders, total_orders] = await Promise.all([
    Order.find(filter)
      .populate("user", "name email")
      .sort(sort_options)
      .skip(skip)
      .limit(limit),

    Order.countDocuments(filter),
  ]);

  const total_pages = Math.ceil(total_orders / limit);

  return {
    orders,
    pagination: {
      current_page: page,
      limit,
      total_orders,
      total_pages,
      has_next_page: page < total_pages,
      has_previous_page: page > 1,
    },
  };
}


export async function get_user_order(
  id: string,
  user_id?: string
) {
  const filter: QueryFilter<IOrder> = {
    _id: new Types.ObjectId(id),
  };

  // Customers can only retrieve their own orders.
  if (user_id) {
    filter.user = new Types.ObjectId(user_id);
  }

  return await Order.findOne(filter).populate(
    "user",
    "name email"
  );
}


// Define the permitted order status transitions.
const allowed_status_transitions: Record<
  OrderStatus,
  OrderStatus[]
> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY"],
  READY: ["OUT_FOR_DELIVERY", "DELIVERED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};


export async function update_order_status(
  order_id: string,
  new_status: OrderStatus
) {
  const order = await Order.findById(order_id);

  if (!order) {
    throw new CustomNotFoundError("Order not found");
  }

  const allowed_transitions =
    allowed_status_transitions[order.status];

  if (!allowed_transitions.includes(new_status)) {
    throw new BadRequestError(
      `Cannot change order status from ${order.status} to ${new_status}`
    );
  }

  // Pickup orders cannot go through delivery.
  if (
    order.order_type === "PICKUP" &&
    new_status === "OUT_FOR_DELIVERY"
  ) {
    throw new BadRequestError(
      "Pickup orders cannot be marked as out for delivery"
    );
  }

  // Delivery orders must go through OUT_FOR_DELIVERY.
  if (
    order.order_type === "DELIVERY" &&
    order.status === "READY" &&
    new_status === "DELIVERED"
  ) {
    throw new BadRequestError(
      "Delivery orders must be marked as out for delivery first"
    );
  }

  order.status = new_status;

  await order.save();

  return order;
}

export async function cancel_order(
  order_id: string,
  user_id: string
) {
  const order = await Order.findOne({
    _id: order_id,
    user: user_id,
  });

  if (!order) {
    throw new CustomNotFoundError("Order not found");
  }

  if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
    throw new BadRequestError(
      "This order can no longer be cancelled"
    );
  }

  order.status = "CANCELLED";

  await order.save();

  return order;
}
