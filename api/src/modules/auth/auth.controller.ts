import type { Request, Response } from "express";
import { signup_schema, login_schema } from "./auth.validation.js";
import { ValidationError } from "../../errors/ValidationError.js";
import argon2 from "argon2";
import { find_user_by_email , register_user, createRefreshToken, ACCESS_TOKEN_EXPIRY } from "./auth.service.js";
import { AppError } from "../../errors/AppError.js";
import { makeJWT, validateJWT } from "../../middleware/authenticate.js";
import { env } from "../../config/env.js";

export async function signup(req: Request, res: Response) {
  const result = signup_schema.safeParse(req.body);

  if (!result.success) {
    throw new ValidationError("Invalid signup data");
  }

  const { name, email, password } = result.data;

  const hashed_password = await hashPassword(password);

  const stored = await register_user(name, email, hashed_password);

  const access_token = makeJWT(
    stored._id.toString(),
    ACCESS_TOKEN_EXPIRY,
    env.JWT_SECRET
  );

  const refresh_token = await createRefreshToken(stored._id);

  res.status(201).json({
    message: "Account created successfully",
    access_token,
    refresh_token,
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

  const access_token = makeJWT(
    user._id.toString(),
    ACCESS_TOKEN_EXPIRY,
    env.JWT_SECRET
  );

  const refresh_token = await createRefreshToken(user._id);

  res.status(200).json({
    message: "Login successful",
    access_token,
    refresh_token,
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

export async function checkPasswordHash(password: string, hash: string): Promise<boolean> {
  return argon2.verify(hash, password);
}
