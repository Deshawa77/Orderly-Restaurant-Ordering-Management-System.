
import jwt from "jsonwebtoken";
import { AppError } from "../errors/AppError.js";
import { BadRequestError } from "../errors/BadRequestError.js";
import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";
import { RefreshToken } from "../models/refreshToken.model.js";
import { INACTIVITY_TIMEOUT, getUserRole } from "../modules/auth/auth.service.js";

interface AccessTokenPayload {
  user_id: string;
  session_id: string;
}

export function makeJWT(
  user_id: string,
  session_id: string,
  expires_in: number,
  secret: string
): string {
  return jwt.sign(
    {
      iss: "restaurant-api",
      sub: user_id,
      sid: session_id,
    },
    secret,
    { expiresIn: expires_in }
  );
}

export function validateJWT(
  token_string: string,
  secret: string
): AccessTokenPayload {
  try {
    const validated = jwt.verify(token_string, secret);

    if (
      typeof validated === "string" ||
      typeof validated.sub !== "string" ||
      typeof validated.sid !== "string" ||
      validated.iss !== "restaurant-api"
    ) {
      throw new Error("Invalid token payload");
    }

    return {
      user_id: validated.sub,
      session_id: validated.sid,
    };
  } catch {
    throw new AppError("Invalid or expired access token", 401);
  }
}

export function extractBearerToken(
  authorization: string | undefined
): string {
  if (!authorization) {
    throw new AppError("Missing authorization header", 401);
  }

  const [schema, token, ...extra] = authorization.split(" ");

  if (schema !== "Bearer" || !token || extra.length > 0) {
    throw new BadRequestError("Invalid authorization header");
  }

  return token;
}

export function getBearerToken(req: Request): string {
  return extractBearerToken(req.get("Authorization"));
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const token = getBearerToken(req);

  const { user_id, session_id } = validateJWT(
    token,
    env.JWT_SECRET
  );

  const session = await RefreshToken.findById(session_id);

  const now = Date.now();

  if (
    !session ||
    session.user_id.toString() !== user_id ||
    session.revoked_at !== null ||
    session.expires_at.getTime() <= now
  ) {
    throw new AppError("Invalid or expired session", 401);
  }

  if (
    now - session.last_activity_at.getTime() >= INACTIVITY_TIMEOUT
  ) {
    session.revoked_at = new Date(now);
    await session.save();

    throw new AppError("Session expired due to inactivity", 401);
  }

  session.last_activity_at = new Date(now);
  await session.save();

  const user_role = await getUserRole(user_id);

  if (!user_role) {
    throw new AppError("User not found", 401);
  }

  res.locals.user_id = user_id;
  res.locals.session_id = session_id;
  res.locals.role = user_role.role;

  next();
}
