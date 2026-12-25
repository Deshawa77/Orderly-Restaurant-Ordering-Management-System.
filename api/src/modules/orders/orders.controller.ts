import { Request, Response } from "express";
import { create_order_schema } from "./orders.validation.js";
import { ValidationError } from "../../errors/ValidationError.js";
import { create_order } from "./orders.service.js";

export async function createUserOrder (req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const results = create_order_schema.safeParse(req.body);

  if (!results.success) {
    throw new ValidationError("Invalid menu data");
  }

  const order = await create_order(user_id, results.data);

  res.status(200).json({
    message: "Order placed successfully",
    order: order,
  });
}
