import { Request, Response } from "express";
import { AppError } from "../../errors/AppError.js";
import { ValidationError } from "../../errors/ValidationError.js";
import { updateUserData, getUserDetails, getAllUsers, getUser, updateUserRole } from "./users.service.js";
import { profile_update_schema, user_details_schema, update_role_schema } from "./users.validation.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";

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

export async function viewAllUsers(req: Request, res: Response) {
  const details = await getAllUsers();

  res.status(200).json({
    users: details,
  });
}

export async function viewUser(req: Request, res: Response) {
  const result = user_details_schema.safeParse(req.params);

  if (!result.success) {
    throw new ValidationError("Invalid user_id");
  }

  const details = await getUser(result.data.id);

  res.status(200).json({
    user: details,
  });
}

export async function updateRole(req: Request, res: Response) {
  const result = update_role_schema.safeParse({
    id: req.params.id,
    role: req.body.role,
  });

  if (!result.success) {
    throw new ValidationError("Invalid user ID or role");
  }

  const { id, role } = result.data;

  const user = await getUser(id);

  if (!user) {
    throw new CustomNotFoundError("User Not Found");
  }

  const details = await updateUserRole(id, role);

  if (!details) {
      throw new CustomNotFoundError("User Not Found");
    }

  res.status(200).json({
    message: "User role updated successfully",
    user: details,
  })
}
