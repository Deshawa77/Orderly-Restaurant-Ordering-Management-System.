import { User } from "../../models/users.model.js";
import { RefreshToken } from "../../models/refreshToken.model.js";
import { PasswordResetToken } from "../../models/passwordResetToken.model.js";
import type { Types } from "mongoose";
import { randomBytes, createHash } from "node:crypto";
import { AppError } from "../../errors/AppError.js";
import { BadRequestError } from "../../errors/BadRequestError.js";

export const ACCESS_TOKEN_EXPIRY = 60 * 60;
export const REFRESH_TOKEN_EXPIRY = 60 * 60 * 24 * 60;
export const INACTIVITY_TIMEOUT = 60 * 60 * 24 * 1000; //milliseconds
export const PASSWORD_RESET_TOKEN_EXPIRY = 60 * 15;

export async function register_user(
  name: string,
  email: string,
  hashed_password: string,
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
  return randomBytes(32).toString("hex");
}

export function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function makePasswordResetToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashPasswordResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createRefreshToken(
  user_id: Types.ObjectId
): Promise<{ refresh_token: string; session_id: string }> {
  const refresh_token = makeRefreshToken();
  const session_id = hashRefreshToken(refresh_token);

  const expires_at = new Date(
    Date.now() + REFRESH_TOKEN_EXPIRY * 1000
  );

  const Refresh_Token = new RefreshToken({
    _id: session_id,
    user_id,
    expires_at,
    revoked_at: null,
    last_activity_at: new Date(),
  });

  await Refresh_Token.save();

  return { refresh_token, session_id };
}

export async function userForRefreshToken(token_hash: string) {
  return await RefreshToken.findById(token_hash);
}

export async function storePasswordResetToken(
  user_id: Types.ObjectId,
  hashed_token: string
): Promise<void> {
  await PasswordResetToken.deleteMany({ user_id });

  const password_reset_token = new PasswordResetToken({
    _id: hashed_token,
    user_id,
    expires_at: new Date(
      Date.now() + PASSWORD_RESET_TOKEN_EXPIRY * 1000
    ),
  });

  await password_reset_token.save();
}

export async function verifyPasswordResetToken(hashed_token: string) {
  const result = await PasswordResetToken.findOne({_id: hashed_token,});

  if (!result || result.used_at !== null || result.expires_at.getTime() <= Date.now()) {
    throw new AppError("Invalid or expired password reset token", 400);
  }

  result.used_at = new Date();
  await result.save();

  return result;
}

export async function updateUserPassword(
  user_id: Types.ObjectId,
  hashed_password: string
) {
  return await User.findByIdAndUpdate(user_id, {
    password: hashed_password,
  });
}

export async function revokeUserRefreshTokens(
  user_id: Types.ObjectId
) {
  return await RefreshToken.updateMany(
    {
      user_id,
      revoked_at: null,
    },
    {
      $set: { revoked_at: new Date() },
    }
  );
}

export async function findOrCreateGoogleUser(
  google_id: string,
  email: string,
  name: string,
  profile_picture: string | undefined,
  email_verified: boolean,
) {
  const existing_google_user = await User.findOne({ google_id });

  if (existing_google_user) {
    if (existing_google_user.email !== email) {
      throw new BadRequestError("Google account email mismatch");
    }

    return existing_google_user;
  }

  const existing_regular_user = await find_user_by_email(email);

  if (existing_regular_user) {
    throw new BadRequestError(
      "An account with this email already exists. Please log in using your existing method."
    );
  }

  const user = new User({
    google_id,
    email,
    name,
    profile_picture,
    email_verified,
    role: "CUSTOMER",
  });

  await user.save();
  return user;
}

export async function getUserRole(user_id: string) {
  return await User.findById(user_id).select("role");
}
