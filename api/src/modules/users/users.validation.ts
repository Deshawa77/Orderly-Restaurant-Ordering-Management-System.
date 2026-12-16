import { z } from "zod";

export const profile_update_schema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  profile_picture: z.string().trim().url().optional(),
});
