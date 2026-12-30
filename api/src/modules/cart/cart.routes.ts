import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { getCart, addToCart, updateCartItem, removeCartItem, clearCart } from "./cart.controller.js";

export const cart = Router()

cart.get("/api/cart", authenticate, authorize("CART_MANAGE"), getCart);

cart.post("/api/cart/items", authenticate, authorize("CART_MANAGE"), addToCart)

cart.patch("/api/cart/items/:menu_item_id", authenticate, authorize("CART_MANAGE"), updateCartItem);

cart.delete("/api/cart/items/:menu_item_id", authenticate, authorize("CART_MANAGE"), removeCartItem);

cart.delete("/api/cart", authenticate, authorize("CART_MANAGE"), clearCart);
