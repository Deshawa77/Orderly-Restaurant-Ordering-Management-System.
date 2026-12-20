import { Request, Response } from "express";
import { create_category_schema, get_categories_schema, user_category_schema } from "./categories.validation.js";
import { create_category, getAllCategories, getCategoryDetails } from "./categories.service.js";
import { ValidationError } from "../../errors/ValidationError.js";

export async function createCategory(req: Request, res: Response) {
  const results = create_category_schema.safeParse(req.body);

  if (!results.success) {
    throw new ValidationError("Invalid category data");
  }

  const { name, description, image } = results.data;

  const category = await create_category(name, description, image);

  res.status(201).json({
    message: "Category created successfully",
    category: category,
  });
}

export async function getCategories(req: Request, res: Response) {
  const results = get_categories_schema.safeParse(req.query);

  if (!results.success) {
    throw new ValidationError("Invalid input");
  }

  const details = await getAllCategories(results.data);

  res.status(200).json(details);
}

export async function getCategory(req: Request, res: Response) {
  const result = user_category_schema.safeParse(req.params);

  if (!result.success) {
    throw new ValidationError("Invalid user_id");
  }

  const details = await getCategoryDetails(result.data.id);

  res.status(200).json({
    category: details,
  });
}
