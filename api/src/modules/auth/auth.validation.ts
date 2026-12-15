
import { z } from "zod";

const password_schema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must not exceed 128 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^A-Za-z0-9\s]/, "Password must contain at least one special character");

export const signup_schema = z.object({
  name: z.string()
    .trim()
    .min(3, "Name must be at least 3 characters")
    .max(100, "Name must not exceed 100 characters"),

  email: z.string()
    .trim()
    .toLowerCase()
    .email("Invalid email address")
    .max(254, "Email address is too long"),

  password: password_schema,
});

export const login_schema = z.object({
  email: z.string()
    .trim()
    .toLowerCase()
    .email("Invalid email address"),

  password: z.string().min(1, "Password is required"),
});

export const change_password_schema = z.object({
  current_password: z.string().min(1, "Current password is required"),
  new_password: password_schema,
}).refine(
  (data) => data.current_password !== data.new_password,
  {
    message: "New password must be different",
    path: ["new_password"],
  }
);

export const forgot_password_schema = z.object({
  email: z.string()
    .trim()
    .toLowerCase()
    .email("Invalid email address"),
});

export const reset_password_schema = z.object({
  token: z.string()
    .regex(/^[a-f0-9]{64}$/i, "Invalid reset token"),

  new_password: password_schema,
});
