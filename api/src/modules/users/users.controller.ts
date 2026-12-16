import { Request, Response } from "express";
import { getUserDetails } from "../auth/auth.service.js";
import { AppError } from "../../errors/AppError.js";
import { ValidationError } from "../../errors/ValidationError.js";
import { updateUserData } from "./users.service.js";
import { profile_update_schema } from "./users.validation.js";

export async function getProfile(req: Request, res: Response) {
  const validatedUserId = res.locals.user_id;
  const details = await getUserDetails(validatedUserId);

  if (!details) {
    throw new AppError("User not found", 404);
  }

  res.status(200).json({
    user: details,
  });
}

export async function updateProfile(req: Request, res: Response) {
  const user_id = res.locals.user_id;
  const result = profile_update_schema.safeParse(req.body);

  if (!result.success) {
    throw new ValidationError("Invalid signup data");
  }

  const { name, profile_picture } = result.data;

  const updated_user = await updateUserData(
    user_id,
    name,
    profile_picture
  );

  if (!updated_user) {
    throw new AppError("User not found", 404);
  }

  res.status(200).json({
    message: "Profile updated successfully",
    user: updated_user,
  });
}
