import { OAuth2Client, CodeChallengeMethod } from "google-auth-library";
import type { Request, Response } from "express";
import { createHash, randomBytes, timingSafeEqual, } from "node:crypto";
import { env } from "../../config/env.js";
import { OAuthTransaction } from "../../models/oauthTransaction.model.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { findOrCreateGoogleUser, createRefreshToken, ACCESS_TOKEN_EXPIRY, REFRESH_TOKEN_EXPIRY } from "./auth.service.js";
import { makeJWT } from "../../middleware/authenticate.js";

export const google_oauth_client = new OAuth2Client(
  env.GOOGLE_CLIENT_ID,
  env.GOOGLE_CLIENT_SECRET,
  env.GOOGLE_CALLBACK_URL
);

export async function getGoogleAuth(_req: Request, res: Response) {
  const state = randomBytes(32).toString("hex");
  const nonce = randomBytes(32).toString("hex");

  const { codeVerifier, codeChallenge } =
    await google_oauth_client.generateCodeVerifierAsync();

  const hashed_state = createHash("sha256")
    .update(state)
    .digest("hex");

  const state_cookie_name = `oauth_state_${hashed_state.slice(0, 16)}`;

  await OAuthTransaction.create({
    _id: hashed_state,
    code_verifier: codeVerifier,
    nonce,
    expires_at: new Date(Date.now() + 5 * 60 * 1000),
  });

  res.cookie(state_cookie_name, state, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 5 * 60 * 1000,
    path: "/api/auth/google/callback",
  });

  const auth_url = google_oauth_client.generateAuthUrl({
    scope: ["openid", "email", "profile"],
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: CodeChallengeMethod.S256,
  });

  res.redirect(auth_url);
}

export async function googleCallback(req: Request, res: Response) {
  const code =
    typeof req.query.code === "string" ? req.query.code : undefined;

  const returned_state =
    typeof req.query.state === "string" ? req.query.state : undefined;

  if (!returned_state) {
    throw new BadRequestError("Missing OAuth state");
  }

  const hashed_state = createHash("sha256")
    .update(returned_state)
    .digest("hex");

  const state_cookie_name = `oauth_state_${hashed_state.slice(0, 16)}`;
  const stored_state = req.cookies?.[state_cookie_name];

  if (typeof stored_state !== "string") {
    throw new BadRequestError("Missing OAuth state cookie");
  }

  const returned_buffer = Buffer.from(returned_state);
  const stored_buffer = Buffer.from(stored_state);

  if (
    returned_buffer.length !== stored_buffer.length ||
    !timingSafeEqual(returned_buffer, stored_buffer)
  ) {
    throw new BadRequestError("Invalid OAuth state");
  }

  const transaction = await OAuthTransaction.findOneAndDelete({
    _id: hashed_state,
    expires_at: { $gt: new Date() },
  });

  res.clearCookie(state_cookie_name, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google/callback",
  });

  if (!transaction) {
    throw new BadRequestError("OAuth transaction is invalid or expired");
  }

  if (typeof req.query.error === "string") {
    throw new BadRequestError(
      "Google authentication was cancelled or rejected"
    );
  }

  if (!code) {
    throw new BadRequestError("Missing authorization code");
  }

  const { tokens } = await google_oauth_client.getToken({
    code,
    codeVerifier: transaction.code_verifier,
  });

  if (!tokens.id_token) {
    throw new BadRequestError("Google did not return an ID token");
  }

  const ticket = await google_oauth_client.verifyIdToken({
    idToken: tokens.id_token,
    audience: env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();

  if (
    !payload ||
    !payload.sub ||
    !payload.email ||
    payload.email_verified !== true
  ) {
    throw new BadRequestError("Unable to verify Google account");
  }

  // Validate the OIDC nonce.
  if (typeof payload.nonce !== "string") {
    throw new BadRequestError("Missing OIDC nonce");
  }

  const expected_nonce = Buffer.from(transaction.nonce);
  const received_nonce = Buffer.from(payload.nonce);

  if (
    expected_nonce.length !== received_nonce.length ||
    !timingSafeEqual(expected_nonce, received_nonce)
  ) {
    throw new BadRequestError("Invalid OIDC nonce");
  }

  const google_user = {
    google_id: payload.sub,
    email: payload.email,
    name: payload.name,
    profile_picture: payload.picture,
    email_verified: payload.email_verified,
  };

  if (!google_user.name) {
    throw new BadRequestError("Google account does not provide a name");
  }

  const user = await findOrCreateGoogleUser(
    google_user.google_id,
    google_user.email,
    google_user.name,
    google_user.profile_picture,
    google_user.email_verified
  );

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
    message: "Google login successful",
    access_token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      profile_picture: user.profile_picture,
      email_verified: user.email_verified,
      role: user.role,
    },
  });
}
