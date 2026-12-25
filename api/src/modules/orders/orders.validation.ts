
import { z } from "zod";

const order_item_schema = z.object({
  menu_item: z.string().regex(/^[a-f\d]{24}$/i, "Invalid menu item ID"),
  quantity: z.number().int().positive("Quantity must be a positive integer"),
});

const delivery_address_schema = z.object({
  address: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(50),
  postal_code: z.string().trim().min(2).max(10).optional(),
});

export const create_order_schema = z.object({
  items: z.array(order_item_schema).min(1, "An order must contain at least one item"),

  order_type: z.enum(["DELIVERY", "PICKUP"]),

  delivery_address: delivery_address_schema.optional(),

  notes: z.string().trim().max(500).optional(),
}).superRefine((data, ctx) => {
  if (data.order_type === "DELIVERY" && !data.delivery_address) {
    ctx.addIssue({
      code: "custom",
      path: ["delivery_address"],
      message: "Delivery address is required for delivery orders",
    });
  }

  if (data.order_type === "PICKUP" && data.delivery_address) {
    ctx.addIssue({
      code: "custom",
      path: ["delivery_address"],
      message: "Pickup orders should not include a delivery address",
    });
  }
});

export type CreateOrderInput = z.infer<typeof create_order_schema>;
