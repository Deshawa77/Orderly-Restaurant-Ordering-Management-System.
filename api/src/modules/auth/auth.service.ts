import { User } from "./auth.model.js";

export async function register_user(
  name: string,
  email: string,
  hashed_password: string
) {
  const user = new User({
    name,
    email,
    password: hashed_password,
  });

  await user.save();

  return user;
}

export async function find_user_by_email(email: string) {
  return await User.findOne({ email });
}
