import type { Request, Response } from "express";
import { signup_schema, login_schema } from "./auth.validation.js";
import { ValidationError } from "../../errors/ValidationError.js";
import argon2 from "argon2";
import { find_user_by_email , register_user } from "./auth.service.js";
import { AppError } from "../../errors/AppError.js";

export async function signup(req: Request, res: Response) {
  const result = signup_schema.safeParse(req.body);

  if (!result.success) {
    throw new ValidationError("Invalid signup data");
  }

  const { name, email, password } = result.data;

  const hashed_password = await hashPassword(password);

  const stored = await register_user(name, email, hashed_password);

  res.status(201).json({
    message: "Account created successfully",
    user: {
      id: stored._id,
      name: stored.name,
      email: stored.email,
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
    user.password,
    password
  );

  if (!verify_password) {
    throw new AppError("Invalid email or password", 401);
  }

  res.status(200).json({
    message: "Login successful",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
}

async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password);
}

async function checkPasswordHash(password: string, hash: string): Promise<boolean> {
  return argon2.verify(hash, password);
}
