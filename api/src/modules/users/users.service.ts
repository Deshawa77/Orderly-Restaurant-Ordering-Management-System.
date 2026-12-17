import { User } from "../../models/auth.model.js";
import { UserRole } from "./user.types.js";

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

export async function getAllUsers() {
  return await User.find().select("-password");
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
