import type { Request, Response } from "express";
import { create_delivery_schema, get_delivery_schema, get_order_delivery_schema, get_deliveries_schema, assign_rider_schema, update_delivery_status_schema, location_schema } from "./delivery.validation.js";
import { create_delivery, get_deliveries, get_delivery, get_available_deliveries, get_available_riders, assign_rider, accept_delivery, update_delivery_status, update_rider_location } from "./delivery.service.js";
import type { DeliveryOwner } from "./delivery.service.js";
import { ValidationError } from "../../errors/ValidationError.js";


export async function createDelivery(req: Request, res: Response) {
  const results = create_delivery_schema.safeParse(req.body);

  if (!results.success) {
    throw new ValidationError("Invalid delivery data");
  }

  const { order_id, location } = results.data;

  const delivery = await create_delivery(
    order_id,
    location,
    get_owner(res).customer
  );

  res.status(201).json({
    message: "Delivery created successfully",
    delivery,
  });
}


export async function getDeliveries(req: Request, res: Response) {
  const results = get_deliveries_schema.safeParse(req.query);

  if (!results.success) {
    throw new ValidationError("Invalid delivery query parameters");
  }

  const result = await get_deliveries(results.data);

  res.status(200).json(result);
}


export async function getMyDeliveries(req: Request, res: Response) {
  const results = get_deliveries_schema.safeParse(req.query);

  if (!results.success) {
    throw new ValidationError("Invalid delivery query parameters");
  }

  const result = await get_deliveries(results.data, res.locals.user_id);

  res.status(200).json(result);
}


export async function getAvailableDeliveries(req: Request, res: Response) {
  const deliveries = await get_available_deliveries();

  res.status(200).json({ deliveries });
}


export async function getAvailableRiders(req: Request, res: Response) {
  const riders = await get_available_riders();

  res.status(200).json({ riders });
}


export async function getDelivery(req: Request, res: Response) {
  const results = get_delivery_schema.safeParse(req.params);

  if (!results.success) {
    throw new ValidationError("Invalid delivery ID");
  }

  const delivery = await get_delivery(
    { _id: results.data.id },
    get_owner(res)
  );

  res.status(200).json({ delivery });
}


export async function getOrderDelivery(req: Request, res: Response) {
  const results = get_order_delivery_schema.safeParse(req.params);

  if (!results.success) {
    throw new ValidationError("Invalid order ID");
  }

  const delivery = await get_delivery(
    { order: results.data.order_id },
    get_owner(res)
  );

  res.status(200).json({ delivery });
}


export async function assignRider(req: Request, res: Response) {
  const params = get_delivery_schema.safeParse(req.params);

  if (!params.success) {
    throw new ValidationError("Invalid delivery ID");
  }

  const body = assign_rider_schema.safeParse(req.body);

  if (!body.success) {
    throw new ValidationError("Invalid rider ID");
  }

  const delivery = await assign_rider(params.data.id, body.data.rider_id);

  res.status(200).json({
    message: "Rider assigned successfully",
    delivery,
  });
}


export async function acceptDelivery(req: Request, res: Response) {
  const results = get_delivery_schema.safeParse(req.params);

  if (!results.success) {
    throw new ValidationError("Invalid delivery ID");
  }

  const delivery = await accept_delivery(results.data.id, res.locals.user_id);

  res.status(200).json({
    message: "Delivery accepted successfully",
    delivery,
  });
}


export async function updateDeliveryStatus(req: Request, res: Response) {
  const params = get_delivery_schema.safeParse(req.params);

  if (!params.success) {
    throw new ValidationError("Invalid delivery ID");
  }

  const body = update_delivery_status_schema.safeParse(req.body);

  if (!body.success) {
    throw new ValidationError("Invalid delivery status");
  }

  const delivery = await update_delivery_status(
    params.data.id,
    res.locals.user_id,
    body.data.status
  );

  res.status(200).json({
    message: "Delivery status updated successfully",
    delivery,
  });
}


export async function updateRiderLocation(req: Request, res: Response) {
  const params = get_delivery_schema.safeParse(req.params);

  if (!params.success) {
    throw new ValidationError("Invalid delivery ID");
  }

  const body = location_schema.safeParse(req.body);

  if (!body.success) {
    throw new ValidationError("Invalid location");
  }

  const delivery = await update_rider_location(
    params.data.id,
    res.locals.user_id,
    body.data
  );

  res.status(200).json({
    message: "Location updated successfully",
    delivery,
  });
}


// Customers and riders only reach their own deliveries. Other roles that get
// this far must have DELIVERY_VIEW_ALL or DELIVERY_CREATE.
function get_owner(res: Response): DeliveryOwner {
  const { user_id, role } = res.locals;

  if (role === "CUSTOMER") return { customer: user_id };
  if (role === "RIDER") return { rider: user_id };

  return {};
}
