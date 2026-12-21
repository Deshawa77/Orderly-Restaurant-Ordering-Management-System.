import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { createCategory, getCategories, getCategory, updateCategory, deleteCategory } from "./categories.controller.js";

export const categories = Router();

categories.post("/", authenticate, authorize("CATEGORY_MANAGE"), createCategory);

categories.get("/", authenticate, getCategories);

categories.get("/:id", authenticate, getCategory);

categories.patch("/:id", authenticate, authorize("CATEGORY_MANAGE"), updateCategory);

categories.delete("/:id", authenticate, authorize("CATEGORY_MANAGE"), deleteCategory);
