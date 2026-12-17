import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { getProfile, updateProfile, viewAllUsers, viewUser, updateRole } from "./users.controller.js";

export const users = Router();

users.get("/me", authenticate, getProfile);

users.patch("/me", authenticate, updateProfile);

users.get("/", authenticate, viewAllUsers);

users.get("/:id", authenticate, viewUser);

users.patch("/:id/role", authenticate, updateRole)
