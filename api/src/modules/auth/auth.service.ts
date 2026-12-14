import { User } from "./auth.model.js";
import { RefreshToken } from "./refreshToken.model.js";
import type { Types } from "mongoose";
import { randomBytes, createHash } from "node:crypto";

export const ACCESS_TOKEN_EXPIRY = 60 * 60;
export const REFRESH_TOKEN_EXPIRY = 60 * 60 * 24 * 60;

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

export function makeRefreshToken(): string {
  const random = randomBytes(32);
  const refresh_token = random.toString("hex");

  return refresh_token;
}


export async function createRefreshToken(user_id: Types.ObjectId): Promise<string> {
  const refresh_token = makeRefreshToken();

  const token_hash = createHash("sha256")
    .update(refresh_token)
    .digest("hex");

  const expires_at = new Date(
    Date.now() + REFRESH_TOKEN_EXPIRY * 1000
  );

  const Refresh_Token = new RefreshToken({
    _id: token_hash,
    user_id,
    expires_at,
    revoked_at: null,
  });

  await Refresh_Token.save();

  return refresh_token;
}

export async function getUserDetails(user_id: string) {
  return await User.findById({ user_id }).select("-password");
}

export async function userForRefreshToken(token_hash: string) {
  return await RefreshToken.findById(token_hash);
}
