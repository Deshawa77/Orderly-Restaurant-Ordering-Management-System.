import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { createMenuItem, getMenu, getMenuItem, updateMenu, deleteMenu } from "./menu.controller.js";

export const menu = Router();

menu.post("/", authenticate, authorize("MENU_MANAGE"), createMenuItem);

menu.get("/", authenticate, getMenu);

menu.get("/:id", authenticate, getMenuItem);

menu.patch("/:id", authenticate, authorize("MENU_MANAGE"), updateMenu);

menu.delete("/:id", authenticate, authorize("MENU_MANAGE"), deleteMenu);
