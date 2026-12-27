import { User } from "../../models/users.model.js";
import { RefreshToken } from "../../models/refreshToken.model.js";
import { PasswordResetToken } from "../../models/passwordResetToken.model.js";
import { UserRole } from "../../types/user.types.js";
import type { QueryFilter, SortOrder } from "mongoose";
import type { IUser } from "../../models/users.model.js";

interface UserFilterInput {
  search?: string;
  role?: UserRole;
  page?: number;
  limit?: number;
  sort_by?: "name" | "email" | "createdAt";
  sort_order?: "asc" | "desc";
}

export async function updateUserData(
  user_id: string,
  name?: string,
  profile_picture?: string
) {
  const updates: any = {};

  if (name !== undefined) updates.name = name;
  if (profile_picture !== undefined) updates.profile_picture = profile_picture;

  return await User.findByIdAndUpdate(
    user_id,
    { $set: updates },
    { new: true, runValidators: true }
  );
}

export async function getUserDetails(user_id: string) {
  return await User.findById(user_id).select("-password");
}

export async function getAllUsers(input: UserFilterInput) {
  const filter: QueryFilter<IUser> = {};

  // Search by name or email
  if (input.search?.trim()) {
    const search_regex = {
      $regex: escapeRegex(input.search.trim()),
      $options: "i" as const,
    };

    filter.$or = [
      { name: search_regex },
      { email: search_regex },
    ];
  }

  // Filter by role
  if (input.role) {
    filter.role = input.role;
  }

  // Pagination
  const page = input.page ?? 1;
  const limit = input.limit ?? 10;
  const skip = (page - 1) * limit;

  // Sorting
  const sort_by = input.sort_by ?? "createdAt";
  const sort_order: SortOrder = input.sort_order === "desc" ? -1 : 1;

  const sort_options: Record<string, SortOrder> = {
    [sort_by]: sort_order,
  };

  // Retrieve users and count matching documents
  const [users, total_users] = await Promise.all([
    User.find(filter)
      .select("-password")
      .sort(sort_options)
      .skip(skip)
      .limit(limit),

    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      current_page: page,
      limit,
      total_users,
      total_pages: Math.ceil(total_users / limit),
    },
  };
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getUser(user_id: string) {
  return await User.findById(user_id).select("-password")
}

export async function updateUserRole(user_id: string, role: UserRole) {
  return await User.findByIdAndUpdate(user_id, {
    role: role
  },
    {
      new: true,
      runValidators: true
  }).select("-password");
}

export async function deleteUserData(user_id: string) {
  const deleted_user = await User.findByIdAndDelete(user_id);

  if (!deleted_user) {
    return null;
  }

  await Promise.all([
    RefreshToken.deleteMany({ user_id }),
    PasswordResetToken.deleteMany({ user_id }),
  ]);

  return deleted_user;
}

export async function updateUserStatus(user_id: string, status: boolean) {
  const updated_user = await User.findByIdAndUpdate(
    user_id,
    { is_active: status },
    {
      new: true,
      runValidators: true,
    }
  ).select("-password");

  if (!updated_user) return null;

  if (!status) {
    await RefreshToken.updateMany(
      { user_id, revoked_at: null },
      { $set: { revoked_at: new Date() } }
    );
  }

  return updated_user;
}
