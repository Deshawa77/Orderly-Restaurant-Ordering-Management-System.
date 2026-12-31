import { Category, ICategory } from "../../models/categories.model.js";
import { Menu } from "../../models/menu.model.js";
import type { QueryFilter, SortOrder } from "mongoose";
import { Types } from "mongoose";

interface CategoryFilterInput {
  name?: string;
  is_active?: boolean;
  page?: number;
  limit?: number;
  sort_by?: "name" | "createdAt";
  sort_order?: "asc" | "desc";
}

export async function create_category(
  name: string,
  description?: string,
  image?: string
) {
  const category = new Category({
    name,
    description,
    image,
  });

  await category.save();

  return category;
}

export async function getAllCategories(input: CategoryFilterInput) {
  const filter: QueryFilter<ICategory> = {};

  // Filter by name
  if (input.name) {
    const name = escapeRegex(input.name.trim());

    filter.name = { $regex: name, $options: "i" };
  }

  // Filter by active status
  if (input.is_active !== undefined) {
    filter.is_active = input.is_active;
  }

  // Pagination
  const page = input.page ?? 1;
  const limit = input.limit ?? 10;
  const skip = (page - 1) * limit;

  // Sorting
  const sort_by = input.sort_by ?? "createdAt";
  const sort_order: SortOrder = input.sort_order === "desc" ? -1 : 1;

  const sort_options: Record<string, SortOrder> = {
    [sort_by]: sort_order,
  };

  // Retrieve categories and count matching documents
  const [categories, total_categories] = await Promise.all([
    Category.find(filter)
      .sort(sort_options)
      .skip(skip)
      .limit(limit),

    Category.countDocuments(filter),
  ]);

  return {
    categories,
    pagination: {
      current_page: page,
      limit,
      total_categories,
      total_pages: Math.ceil(total_categories / limit),
    },
  };
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getCategoryDetails(category_id: string) {
  return await Category.findById(category_id);
}


export async function update_category(
  category_id: string,
  updates: {
    name?: string;
    description?: string;
    image?: string;
    is_active?: boolean;
  }
) {
  const category = await Category.findById(category_id);

  if (!category) {
    return null;
  }

  Object.assign(category, updates);

  await category.save();

  return category;
}

export async function delete_category(category_id: string) {
  const has_menu = await Menu.exists({ category: category_id });

  if (has_menu) {
    return await Category.findByIdAndUpdate(
      category_id,
      { is_active: false },
      { new: true }
    );
  }

  return await Category.findByIdAndDelete(category_id);
}
