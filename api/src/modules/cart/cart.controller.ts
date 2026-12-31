import { Request, Response } from "express";
import { get_cart, add_to_cart, update_cart_item, remove_cart_item, clear_cart } from "./cart.service.js";
import { add_to_cart_schema, remove_cart_item_schema } from "./cart.validation.js";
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

  const { menu_item_id, quantity } = results.data

  const cart = await add_to_cart(user_id, menu_item_id, quantity);

  res.status(200).json({
    message: "Item added to cart",
    cart: cart,
  })
}

export async function updateCartItem(req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const results = add_to_cart_schema.safeParse({
    menu_item_id: req.params.menu_item_id,
    quantity: req.body?.quantity,
  });

  if (!results.success) {
    throw new ValidationError("Invalid cart data");
  }

  const { menu_item_id, quantity } = results.data

  const cart = await update_cart_item(user_id, menu_item_id, quantity);

  res.status(200).json({
    message: "Items updated",
    cart: cart,
  });
}

export async function removeCartItem(req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const results = remove_cart_item_schema.safeParse(req.params);

  if (!results.success) {
    throw new ValidationError("Invalid cart id");
  }

  const { menu_item_id } = results.data;

  const cart = await remove_cart_item(user_id, menu_item_id);

  res.status(200).json({
    message: "Items removed",
    cart: cart,
  });
}

export async function clearCart(req: Request, res: Response) {
  const user_id = res.locals.user_id;

  const cart = await clear_cart(user_id);

  res.status(200).json({
    message: "Cart cleared",
    cart: cart,
  });
}
