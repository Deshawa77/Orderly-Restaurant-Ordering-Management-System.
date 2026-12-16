import { User } from "../../models/auth.model.js";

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
