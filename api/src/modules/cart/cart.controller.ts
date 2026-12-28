import { Request, Response } from "express";
import { get_cart } from "./cart.service.js";

export async function getCart(req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const cart = await get_cart(user_id);
  res.status(200).json({
    cart: cart,
  })
}
