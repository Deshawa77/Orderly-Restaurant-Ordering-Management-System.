import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { createMenuItem, getMenu } from "./menu.controller.js";

const menu = Router();

menu.post("/", authenticate, authorize("MENU_MANAGE"), createMenuItem);

menu.get("/", authenticate, getMenu);
