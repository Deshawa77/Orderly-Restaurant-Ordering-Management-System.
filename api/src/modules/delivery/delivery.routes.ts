import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { createDelivery, getDeliveries, getMyDeliveries, getAvailableDeliveries, getAvailableRiders, getDelivery, getOrderDelivery, assignRider, acceptDelivery, updateDeliveryStatus, updateRiderLocation } from "./delivery.controller.js";

export const delivery = Router();

delivery.post("/", authenticate, authorize("DELIVERY_CREATE"), createDelivery);

delivery.get("/", authenticate, authorize("DELIVERY_VIEW_ALL"), getDeliveries);

// These fixed paths must stay above "/:id".
delivery.get("/riders", authenticate, authorize("DELIVERY_ASSIGN"), getAvailableRiders);

delivery.get("/available", authenticate, authorize("DELIVERY_UPDATE_OWN"), getAvailableDeliveries);

delivery.get("/my", authenticate, authorize("DELIVERY_UPDATE_OWN"), getMyDeliveries);

delivery.get("/order/:order_id", authenticate, authorize("DELIVERY_VIEW_ALL", "DELIVERY_VIEW_OWN"), getOrderDelivery);

delivery.get("/:id", authenticate, authorize("DELIVERY_VIEW_ALL", "DELIVERY_VIEW_OWN"), getDelivery);

delivery.patch("/:id/assign", authenticate, authorize("DELIVERY_ASSIGN"), assignRider);

delivery.patch("/:id/accept", authenticate, authorize("DELIVERY_UPDATE_OWN"), acceptDelivery);

delivery.patch("/:id/status", authenticate, authorize("DELIVERY_UPDATE_OWN"), updateDeliveryStatus);

delivery.patch("/:id/location", authenticate, authorize("DELIVERY_UPDATE_OWN"), updateRiderLocation);
