import { Request, Response } from "express";
import { create_category_schema, get_categories_schema, user_category_schema, update_category_schema, delete_category_schema } from "./categories.validation.js";
import { create_category, getAllCategories, getCategoryDetails, update_category, delete_category } from "./categories.service.js";
import { ValidationError } from "../../errors/ValidationError.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";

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
    throw new ValidationError("Invalid category_id");
  }

  const details = await getCategoryDetails(result.data.id);

  res.status(200).json({
    category: details,
  });
}


export async function updateCategory(req: Request, res: Response) {
  const result = update_category_schema.safeParse({
    ...req.body,
    id: req.params.id,
  });

  if (!result.success) {
    throw new ValidationError("Invalid category data");
  }

  const { id, ...updates } = result.data;

  const updated_category = await update_category(id, updates);

  if (!updated_category) {
    throw new CustomNotFoundError("Category not found");
  }

  res.status(200).json({
    message: "Category updated successfully",
    category: updated_category,
  });
}

export async function deleteCategory(req: Request, res: Response) {
  const result = delete_category_schema.safeParse(req.params);

  if (!result.success) {
    throw new ValidationError("Invalid category ID");
  }

  const { id } = result.data;

  const category = await delete_category(id);

  if (!category) {
    throw new CustomNotFoundError("Category not found");
  }

  res.status(200).json({
      message: category.is_active
        ? "Category deleted successfully"
        : "Category deactivated because it contains menu items",
    });
}
