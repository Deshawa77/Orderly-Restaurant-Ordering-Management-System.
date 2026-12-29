import { Request, Response } from "express";
import { get_cart } from "./cart.service.js";
import { add_to_cart_schema } from "./cart.validation.js";
import { ValidationError } from "../../errors/ValidationError.js";

export async function getCart(req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const cart = await get_cart(user_id);
  res.status(200).json({
    cart: cart,
  })
}

export async function addToCart(req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const results = add_to_cart_schema.safeParse(req.body);

  if (!results.success) {
    throw new ValidationError("Invalid cart data");
  }
}
