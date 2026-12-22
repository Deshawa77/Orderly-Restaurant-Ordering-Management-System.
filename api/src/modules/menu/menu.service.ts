import { Types } from "mongoose";
import { Menu } from "../../models/menu.model.js";
import { Category } from "../../models/categories.model.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { IMenuItem } from "../../models/menu.model.js";
import type { QueryFilter, SortOrder } from "mongoose";


interface MenuFilterInput {
  name?: string;
  category?: string;
  is_available?: boolean;
  page?: number;
  limit?: number;
  sort_by?: "name" | "price" | "createdAt";
  sort_order?: "asc" | "desc";
}

export async function createMenu(
  name: string,
  description: string | undefined,
  price: number,
  category_id: string,
  image?: string
) {
  const category = await Category.findById(category_id);

  if (!category) {
    throw new CustomNotFoundError("Category not found");
  }

  if (!category.is_active) {
    throw new BadRequestError("Cannot add menu items to an inactive category");
  }

  const menu = new Menu({
    name,
    description,
    price,
    category: new Types.ObjectId(category_id),
    image,
  });

  await menu.save();

  return menu;
}

export async function getAllMenu(input: MenuFilterInput) {
  const filter: QueryFilter<IMenuItem> = {};

  // Filter by name
  if (input.name) {
    const name = escapeRegex(input.name.trim());
    filter.name = { $regex: name, $options: "i" };
  }

  // Filter by category
  if (input.category) {
    filter.category = new Types.ObjectId(input.category);
  }

  // Filter by availability
  if (input.is_available !== undefined) {
    filter.is_available = input.is_available;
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

  // Retrieve menu items and count matching documents
  const [menu_items, total_menu_items] = await Promise.all([
    Menu.find(filter)
      .sort(sort_options)
      .skip(skip)
      .limit(limit),

    Menu.countDocuments(filter),
  ]);

  return {
    menu_items,
    pagination: {
      current_page: page,
      limit,
      total_menu_items,
      total_pages: Math.ceil(total_menu_items / limit),
    },
  };
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
