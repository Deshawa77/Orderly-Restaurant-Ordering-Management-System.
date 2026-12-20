import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { createCategory, getCategories, getCategory } from "./categories.controller.js";

export const categories = Router();

categories.post("/", authenticate, authorize("CATEGORY_MANAGE"), createCategory);

categories.get("/", authenticate, getCategories);

categories.get("/:id", authenticate, getCategory);
