import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { getProfile } from "./users.controller.js";

export const users = Router();

users.get("/me", authenticate, getProfile);

users.patch("/me")
