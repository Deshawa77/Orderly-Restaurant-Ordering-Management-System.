import { z } from "zod";

export const profile_update_schema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  profile_picture: z.string().trim().url().optional(),
});

export const user_details_schema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i),
});

export const update_role_schema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i),
  role: z.enum(["CUSTOMER", "ADMIN", "KITCHEN_STAFF", "STAFF", "RIDER"]),
});

export const delete_user_schema = z.object({
  user_id: z.string().regex(/^[a-f\d]{24}$/i),
});

export const get_users_schema = z.object({
  search: z.string().trim().min(1).optional(),
  role: z.enum(["CUSTOMER", "ADMIN", "KITCHEN_STAFF", "STAFF", "RIDER"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sort_by: z.enum(["name", "email", "createdAt"]).default("createdAt"),
  sort_order: z.enum(["asc", "desc"]).default("asc"),
});

export const change_users_status = z.object({
  is_active: z.boolean(),
});
