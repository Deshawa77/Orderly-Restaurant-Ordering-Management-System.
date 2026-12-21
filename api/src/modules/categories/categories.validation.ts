import { z } from "zod";

export const create_category_schema = z.object({
  name: z.string().trim().min(2).max(50),
  description: z.string().trim().max(200).optional(),
  image: z.string().trim().url().optional(),
});

export const get_categories_schema = z.object({
  name: z.string().trim().min(1).optional(),
  is_active: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sort_by: z.enum(["name", "createdAt"]).default("createdAt"),
  sort_order: z.enum(["asc", "desc"]).default("asc"),
});

export const user_category_schema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i),
});


export const update_category_schema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i),
  name: z.string().trim().min(2).max(50).optional(),
  description: z.string().trim().max(200).optional(),
  image: z.string().trim().url().optional(),
  is_active: z.boolean().optional(),
}).refine(
  (data) => {
    return Object.keys(data).some((key) => key !== "id");
  },
  { message: "At least one field must be provided" }
);

export const delete_category_schema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i),
});
