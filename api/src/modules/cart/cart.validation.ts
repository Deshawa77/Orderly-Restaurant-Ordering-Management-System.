import { z } from "zod";

const object_id_regex = /^[a-f\d]{24}$/i;

export const add_to_cart_schema = z.object({
  menu_item_id: z.string().regex(object_id_regex, "Invalid menu item ID"),
  quantity: z.number().int().positive("Quantity must be a positive integer"),
})

export const remove_cart_item_schema = z.object({
  menu_item_id: z.string().regex(object_id_regex, "Invalid menu item ID"),
})
