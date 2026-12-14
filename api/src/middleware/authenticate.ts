import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";
import { AppError } from "../errors/AppError.js";
import { BadRequestError } from "../errors/BadRequestError.js";
import { auth } from "../modules/auth/auth.routes.js";
import type { Request, Response, NextFunction } from "express";
import { randomBytes } from "crypto";
import { env } from "../config/env.js";

type payload = Pick<JwtPayload, "iss" | "sub" | "iat" | "exp">;

export function makeJWT(userID: string, expiresIn: number, secret: string ): string {
  const jwtToken = jwt.sign(
    {
      iss: "restaurant-api",
      sub: userID,
    },
    secret,
    {
      expiresIn,
    }
  );

  return jwtToken;
}

export function validateJWT(tokenString: string, secret: string): string {
  try {
    const validated = jwt.verify(tokenString, secret);

    if (typeof validated === "string" || !validated.sub) {
      throw new AppError("Invalid token", 401);
    }

    return validated.sub;
  } catch (err) {
    throw new AppError("Invalid or expired token", 401);
  }
}

export function extractBearerToken(authorization: string | undefined): string {
  if (!authorization) {
    throw new BadRequestError("Invalid request");
  }

  const arr = authorization.split(" ");
  const schema = arr[0];
  const token = arr[1];

  if (schema !== "Bearer" || !token || arr.length !== 2) {
    throw new BadRequestError("Invalid request");
  }

  return token;
}

export function getBearerToken(req: Request): string {
  const BearerToken = req.get("Authorization");
  if (!BearerToken) {
    throw new BadRequestError("Invalid request");
  }

  const token = extractBearerToken(BearerToken);
  return token;
}

export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const token = getBearerToken(req);

  const user_id = validateJWT(token, env.JWT_SECRET);

  res.locals.user_id = user_id;

  next();
}
