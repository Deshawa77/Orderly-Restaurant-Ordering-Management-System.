import express from "express";
import { Router } from "express";
import { signup, login, getProfile, refresh, logout } from "./auth.controller.js";
import { authenticate } from "../../middleware/authenticate.js";

export const auth = Router();

auth.post("/signup", signup);

auth.post("/login", login);

auth.get("/me", authenticate, getProfile);

auth.post("/refresh", refresh);

auth.post("/logout", logout);
