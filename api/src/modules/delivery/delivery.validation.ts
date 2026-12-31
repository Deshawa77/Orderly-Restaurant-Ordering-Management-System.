import { z } from "zod";
import { DELIVERY_STATUSES } from "../../models/delivery.model.js";

const object_id_regex = /^[a-f\d]{24}$/i;

const latitude_schema = z.number().min(-90).max(90);
const longitude_schema = z.number().min(-180).max(180);

export const location_schema = z.object({
  latitude: latitude_schema,
  longitude: longitude_schema,
});

export const create_delivery_schema = z.object({
  order_id: z.string().regex(object_id_regex, "Invalid order ID"),
  // The pin the customer dropped on the map.
  location: location_schema,
});

export const get_delivery_schema = z.object({
  id: z.string().regex(object_id_regex, "Invalid delivery ID"),
});

export const get_order_delivery_schema = z.object({
  order_id: z.string().regex(object_id_regex, "Invalid order ID"),
});

export const get_deliveries_schema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(DELIVERY_STATUSES).optional(),
  sort_order: z.enum(["asc", "desc"]).default("desc"),
});

export type GetDeliveriesInput = z.infer<typeof get_deliveries_schema>;

export const assign_rider_schema = z.object({
  rider_id: z.string().regex(object_id_regex, "Invalid rider ID"),
});

// The only two steps a rider can report.
export const update_delivery_status_schema = z.object({
  status: z.enum(["PICKED_UP", "DELIVERED"]),
});
