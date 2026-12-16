
import type { Request, Response } from "express";
import { signup_schema, login_schema, change_password_schema, forgot_password_schema, reset_password_schema } from "./auth.validation.js";
import { ValidationError } from "../../errors/ValidationError.js";
import { User } from "./auth.model.js";
import argon2 from "argon2";
import {
  find_user_by_email,
  register_user,
  createRefreshToken,
  getUserDetails,
  userForRefreshToken,
  ACCESS_TOKEN_EXPIRY,
  REFRESH_TOKEN_EXPIRY,
  hashRefreshToken,
  INACTIVITY_TIMEOUT,
  makePasswordResetToken,
  hashPasswordResetToken,
  storePasswordResetToken,
  verifyPasswordResetToken,
  updateUserPassword,
  revokeUserRefreshTokens,
} from "./auth.service.js";
import { AppError } from "../../errors/AppError.js";
import { makeJWT } from "../../middleware/authenticate.js";
import { env } from "../../config/env.js";
import { sendPasswordResetEmail } from "./email.service.js";

export async function signup(req: Request, res: Response) {
  const result = signup_schema.safeParse(req.body);

  if (!result.success) {
    throw new ValidationError("Invalid signup data");
  }

  const { name, email, password } = result.data;

  const hashed_password = await hashPassword(password);

  const stored = await register_user(name, email, hashed_password);

  const { refresh_token, session_id } = await createRefreshToken(stored._id);

  const access_token = makeJWT(
    stored._id.toString(),
    session_id,
    ACCESS_TOKEN_EXPIRY,
    env.JWT_SECRET
  );

  res.cookie("refresh_token", refresh_token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: REFRESH_TOKEN_EXPIRY * 1000,
    path: "/api/auth",
  });

  res.status(201).json({
    message: "Account created successfully",
    access_token,
    user: {
      id: stored._id,
      name: stored.name,
      email: stored.email,
      createdAt: stored.createdAt,
      updatedAt: stored.updatedAt,
    },
  });
}

export async function login(req: Request, res: Response) {
  const result = login_schema.safeParse(req.body);

  if (!result.success) {
    throw new ValidationError("Invalid login data");
  }

  const { email, password } = result.data;

  const user = await find_user_by_email(email);

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const verify_password = user.password
    ? await checkPasswordHash(password, user.password)
    : false;

  if (!verify_password) {
    throw new AppError("Invalid email or password", 401);
  }

  const { refresh_token, session_id } = await createRefreshToken(user._id);

  const access_token = makeJWT(
    user._id.toString(),
    session_id,
    ACCESS_TOKEN_EXPIRY,
    env.JWT_SECRET
  );

  res.cookie("refresh_token", refresh_token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: REFRESH_TOKEN_EXPIRY * 1000,
    path: "/api/auth",
  });

  res.status(200).json({
    message: "Login successful",
    access_token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  });
}

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password);
}

export async function checkPasswordHash(
  password: string,
  hash: string
): Promise<boolean> {
  return argon2.verify(hash, password);
}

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

export async function refresh(req: Request, res: Response) {
  const refresh_token = req.cookies.refresh_token;

  if (!refresh_token) {
    throw new AppError("Refresh token missing", 401);
  }

  const token_hash = hashRefreshToken(refresh_token);
  const result = await userForRefreshToken(token_hash);

  const now = Date.now();

  if (
    !result ||
    result.expires_at.getTime() <= now ||
    result.revoked_at !== null
  ) {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  if (
    now - result.last_activity_at.getTime() >= INACTIVITY_TIMEOUT
  ) {
    result.revoked_at = new Date(now);
    await result.save();

    res.clearCookie("refresh_token", {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth",
    });

    throw new AppError("Session expired due to inactivity", 401);
  }

  result.last_activity_at = new Date(now);
  await result.save();

  const access_token = makeJWT(
    result.user_id.toString(),
    token_hash,
    ACCESS_TOKEN_EXPIRY,
    env.JWT_SECRET
  );

  res.status(200).json({ token: access_token });
}

export async function logout(req: Request, res: Response) {
  const refresh_token = req.cookies.refresh_token;

  if (!refresh_token) {
    throw new AppError("Refresh token missing", 401);
  }

  const token_hash = hashRefreshToken(refresh_token);
  const result = await userForRefreshToken(token_hash);

  if (
    !result ||
    result.expires_at.getTime() <= Date.now() ||
    result.revoked_at !== null
  ) {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  result.revoked_at = new Date();
  await result.save();

  res.clearCookie("refresh_token", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
  });

  res.status(204).send();
}

export async function forgot_password(req: Request, res: Response) {
  const result = forgot_password_schema.safeParse(req.body);

  if (!result.success) {
    throw new ValidationError("Invalid email address");
  }

  const email = result.data.email;
  const user = await find_user_by_email(email);

  if (!user) {
    return res.status(200).json({
      message: "If an account exists, a password reset email will be sent.",
    });
  }

  const raw_token = makePasswordResetToken();
  const hashed_token = hashPasswordResetToken(raw_token);

  await storePasswordResetToken(user._id, hashed_token);

  const reset_link = `${env.FRONTEND_URL}/reset-password?token=${raw_token}`;

  await sendPasswordResetEmail(email, reset_link);

  return res.status(200).json({
    message: "If an account exists, a password reset email will be sent.",
  });
}

export async function reset_password(req: Request, res: Response) {
  const result = reset_password_schema.safeParse(req.body);

  if (!result.success) {
    throw new ValidationError("Invalid password reset data");
  }

  const { token, new_password } = result.data;

  const hashed_token = hashPasswordResetToken(token);
  const reset_record = await verifyPasswordResetToken(hashed_token);

  const hashed_password = await hashPassword(new_password);

  await updateUserPassword(reset_record.user_id, hashed_password);
  await revokeUserRefreshTokens(reset_record.user_id);

  res.clearCookie("refresh_token", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
  });

  return res.status(200).json({
    message: "Password reset successfully",
  });
}

export async function change_password(req: Request, res: Response) {
  const result = change_password_schema.safeParse(req.body);

  if (!result.success) {
    throw new ValidationError("Invalid password data");
  }

  const { current_password, new_password } = result.data;
  const user_id = res.locals.user_id;

  if (current_password === new_password) {
    throw new ValidationError("New password must be different");
  }

  const user_details = await User.findById(user_id);

  if (!user_details) {
    throw new AppError("User not found", 404);
  }

  const verify_password = user_details.password? await checkPasswordHash(
    current_password,
    user_details.password) : false;

  if (!verify_password) {
    throw new AppError("Invalid password", 401);
  }

  const hashed_new_password = await hashPassword(new_password);

  await updateUserPassword(user_id, hashed_new_password);
  await revokeUserRefreshTokens(user_id);

  res.clearCookie("refresh_token", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
  });

  return res.status(200).json({
    message: "Password changed successfully",
  });
}
