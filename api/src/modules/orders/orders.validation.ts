import { z } from "zod";
import { ORDER_STATUSES } from "../../models/orders.model.js";

const object_id_regex = /^[a-f\d]{24}$/i;

const order_item_schema = z.object({
  menu_item: z.string().regex(object_id_regex, "Invalid menu item ID"),
  quantity: z.number().int().positive("Quantity must be a positive integer"),
});

const delivery_address_schema = z.object({
  address: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(50),
  postal_code: z.string().trim().min(2).max(10).optional(),
});

export const create_order_schema = z
  .object({
    items: z.array(order_item_schema).min(1, "An order must contain at least one item"),
    order_type: z.enum(["DELIVERY", "PICKUP"]),
    delivery_address: delivery_address_schema.optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .superRefine((data, ctx) => {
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

export const get_order_schema = z.object({
  id: z.string().regex(object_id_regex, "Invalid order ID"),
});

const date_schema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Invalid date");

export const get_orders_schema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    status: z.enum(ORDER_STATUSES).optional(),
    start_date: date_schema.optional(),
    end_date: date_schema.optional(),
    search: z.string().regex(object_id_regex, "Search must be a valid order ID").optional(),
    sort_by: z.enum(["createdAt", "total_amount", "status"]).default("createdAt"),
    sort_order: z.enum(["asc", "desc"]).default("desc"),
  })
  .superRefine((data, ctx) => {
    if (
      data.start_date &&
      data.end_date &&
      data.start_date > data.end_date
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["end_date"],
        message: "End date cannot be earlier than start date",
      });
    }
  });

export type GetOrdersInput = z.infer<typeof get_orders_schema>;

export const update_order_status_schema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export type UpdateOrderStatusInput = z.infer<
  typeof update_order_status_schema
>;
