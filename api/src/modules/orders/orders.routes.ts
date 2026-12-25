import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { createUserOrder } from "./orders.controller.js";

export const orders = Router();

orders.post("/", authenticate, authorize("ORDER_CREATE"), createUserOrder);
