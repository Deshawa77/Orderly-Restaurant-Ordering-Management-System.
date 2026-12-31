import { Request, Response } from "express";
import { AppError } from "../../errors/AppError.js";
import { ValidationError } from "../../errors/ValidationError.js";
import { updateUserData, getUserDetails, getAllUsers, getUser, updateUserRole, deleteUserData, updateUserStatus } from "./users.service.js";
import { profile_update_schema, user_details_schema, update_role_schema, delete_user_schema, get_users_schema, change_users_status } from "./users.validation.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";
import { BadRequestError } from "../../errors/BadRequestError.js";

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
  const results = get_users_schema.safeParse(req.query);

  if (!results.success) {
    throw new ValidationError("Invalid input");
  }

  const details = await getAllUsers(results.data);

  res.status(200).json(details);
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

export async function deleteUser(req: Request, res: Response) {
  const result = delete_user_schema.safeParse(req.params.id);

  if (!result.success) {
    throw new ValidationError("Invalid user ID or role");
  }

  const { user_id } = result.data;

  if (typeof user_id !== "string") {
      throw new BadRequestError("Invalid user ID");
    }

    if (user_id === res.locals.user_id) {
      throw new BadRequestError("You cannot delete your own account");
    }

  const deleted_user = await deleteUserData(user_id);

  if (!deleted_user) {
    throw new CustomNotFoundError("User not found");
  }

  res.status(200).json({
    message: "User deleted successfully",
  });
}

export async function changeStatus(req: Request, res: Response) {
  const user_id = req.params.id;

  const results = change_users_status.safeParse({
    is_active: req.body.is_active,
  });

  if (!results.success) {
    throw new ValidationError("Invalid account status");
  }

  const { is_active } = results.data;

  if (typeof user_id !== "string") {
      throw new BadRequestError("Invalid user ID");
    }

    if (user_id === res.locals.user_id) {
      throw new BadRequestError("You cannot delete your own account");
  }

  const updated_status = await updateUserStatus(user_id, is_active);

  if (!updated_status) {
    throw new CustomNotFoundError("User not found");
  }

  res.status(200).json({
    message: "Status updated successfully",
  });

}
