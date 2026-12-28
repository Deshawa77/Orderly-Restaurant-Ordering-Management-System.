import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { getCart } from "./cart.controller.js";

const cart = Router()

cart.get("/api/cart", authenticate, authorize("CART_MANAGE"), getCart);
