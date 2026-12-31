import { z } from "zod";

const object_id_regex = /^[a-f\d]{24}$/i;

export const get_notifications_schema = z.object({
  is_read: z
    .string()
    .optional()
    .transform((value) => {
      if (value === "true") return true;
      if (value === "false") return false;
      return undefined;
    }),

  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sort_by: z.enum(["createdAt"]).default("createdAt"),
  sort_order: z.enum(["asc", "desc"]).default("desc"),
});

export const notification_id_schema = z.object({
  id: z.string().regex(object_id_regex, "Invalid notification ID"),
});

export type GetNotificationsInput = z.infer<typeof get_notifications_schema>;
