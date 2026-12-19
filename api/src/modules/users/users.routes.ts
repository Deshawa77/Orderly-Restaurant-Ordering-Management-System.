import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { getProfile, updateProfile, viewAllUsers, viewUser, updateRole, deleteUser, changeStatus } from "./users.controller.js";

export const users = Router();

users.get("/me", authenticate, getProfile);

users.patch("/me", authenticate, updateProfile);

users.get("/", authenticate, authorize("USER_MANAGE"), viewAllUsers);

users.get("/:id", authenticate, authorize("USER_MANAGE"), viewUser);

users.patch("/:id/role", authenticate, authorize("USER_MANAGE"), updateRole);

users.delete("/:id", authenticate, authorize("USER_MANAGE"), deleteUser);

users.patch("/:id/status", authenticate, authorize("USER_MANAGE"), changeStatus);
