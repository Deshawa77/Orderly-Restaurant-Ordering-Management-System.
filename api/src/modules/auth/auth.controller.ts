
import type { Request, Response } from "express";
import { signup_schema, login_schema } from "./auth.validation.js";
import { ValidationError } from "../../errors/ValidationError.js";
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
} from "./auth.service.js";
import { AppError } from "../../errors/AppError.js";
import { makeJWT } from "../../middleware/authenticate.js";
import { env } from "../../config/env.js";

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

  const verify_password = await checkPasswordHash(
    password,
    user.password
  );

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
