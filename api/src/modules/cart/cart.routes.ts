import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { getCart, addToCart } from "./cart.controller.js";

const cart = Router()

cart.get("/api/cart", authenticate, authorize("CART_MANAGE"), getCart);

cart.post("/api/cart/items", authenticate, authorize("CART_MANAGE"), addToCart)
