import express from "express";
import { Router } from "express";
import {
  signup,
  login,
  getProfile,
  refresh,
  logout,
  forgot_password,
  reset_password,
  change_password,
} from "./auth.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { getGoogleAuth, googleCallback } from "./oauth.service.js";

export const auth = Router();

auth.post("/signup", signup);

auth.post("/login", login);

auth.get("/me", authenticate, getProfile);

auth.post("/refresh", refresh);

auth.post("/logout", logout);

auth.post("forgot-password", forgot_password);

auth.post("reset-password", reset_password);

auth.post("change-password", authenticate, change_password);

auth.get("/google", getGoogleAuth);

auth.get("google/callback", googleCallback);
