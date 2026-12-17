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
  role: z.enum(["CUSTOMER", "ADMIN", "KITCHEN_STAFF", "STAFF"]),
})
