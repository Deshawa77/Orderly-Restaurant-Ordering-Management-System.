import type { Request, Response } from "express";
import { create_order_schema, get_order_schema, get_orders_schema, update_order_status_schema} from "./orders.validation.js";
import { create_order, get_orders, get_user_order, update_order_status, cancel_order } from "./orders.service.js";
import { ValidationError } from "../../errors/ValidationError.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";


export async function createUserOrder(
  req: Request,
  res: Response
) {
  const results = create_order_schema.safeParse(req.body);

  if (!results.success) {
    throw new ValidationError("Invalid order data");
  }

  const user_id = res.locals.user_id;

  const order = await create_order(user_id, results.data);

  res.status(201).json({
    message: "Order placed successfully",
    order,
  });
}


export async function getOrders(
  req: Request,
  res: Response
) {
  const results = get_orders_schema.safeParse(req.query);

  if (!results.success) {
    throw new ValidationError("Invalid order query parameters");
  }

  const user_id = res.locals.user_id;
  const role = res.locals.role;

  // Customers receive only their own order history.
  // Other roles reaching this controller must have ORDER_VIEW_ALL.
  const customer_id = role === "CUSTOMER" ? user_id : undefined;

  const result = await get_orders(customer_id, results.data);

  res.status(200).json(result);
}


export async function getUserOrder(
  req: Request,
  res: Response
) {
  const results = get_order_schema.safeParse(req.params);

  if (!results.success) {
    throw new ValidationError("Invalid order ID");
  }

  const user_id = res.locals.user_id;
  const role = res.locals.role;

  const order = await get_user_order(
    results.data.id,
    role === "CUSTOMER" ? user_id : undefined
  );

  if (!order) {
    throw new CustomNotFoundError("Order not found");
  }

  res.status(200).json({ order });
}


export async function updateOrderStatus(
  req: Request,
  res: Response
) {
  const params = get_order_schema.safeParse(req.params);

  if (!params.success) {
    throw new ValidationError("Invalid order ID");
  }

  const body = update_order_status_schema.safeParse(req.body);

  if (!body.success) {
    throw new ValidationError("Invalid order status");
  }

  const order = await update_order_status(
    params.data.id,
    body.data.status
  );

  res.status(200).json({
    message: "Order status updated successfully",
    order,
  });
}

export async function cancelUserOrder(req: Request, res: Response) {
  const results = get_order_schema.safeParse(req.params);

  if (!results.success) {
    throw new ValidationError("Invalid order ID");
  }

  const user_id = res.locals.user_id;
  const order = await cancel_order(results.data.id, user_id);

  res.status(200).json({
    message: "Order cancelled successfully",
    order,
  });
}
