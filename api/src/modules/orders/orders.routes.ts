import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { createUserOrder, getOrders, getUserOrder, updateOrderStatus, cancelUserOrder } from "./orders.controller.js";

export const orders = Router();

orders.post("/", authenticate, authorize("ORDER_CREATE"), createUserOrder);

orders.get("/", authenticate, authorize("ORDER_VIEW_ALL", "ORDER_VIEW_OWN"), getOrders);

orders.get("/:id", authenticate, authorize("ORDER_VIEW_ALL", "ORDER_VIEW_OWN"), getUserOrder);

orders.patch("/:id/status", authenticate, authorize("ORDER_UPDATE_STATUS"), updateOrderStatus);

orders.patch("/:id/cancel", authenticate, authorize("ORDER_CANCEL_OWN"), cancelUserOrder);
