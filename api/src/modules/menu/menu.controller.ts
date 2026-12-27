import { Request, Response } from "express";
import { create_menu_schema, get_menu_schema, get_menu_Item_schema, update_menu_schema, delete_menu_schema } from "./menu.validation.js";
import { ValidationError } from "../../errors/ValidationError.js";
import { createMenu, getAllMenu, getMenuItemDetails, update_menu, delete_menu_item } from "./menu.service.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";

export async function createMenuItem(req: Request, res: Response) {
  const results = create_menu_schema.safeParse(req.body);

  if (!results.success) {
    throw new ValidationError("Invalid menu data");
  }

  const { name, description, price, category, image } = results.data;

  const menu = await createMenu(name, description, price, category, image);

  res.status(201).json({
    message: `${name} created successfully`,
    menu: menu,
  });
}

export async function getMenu(req: Request, res: Response) {
  const results = get_menu_schema.safeParse(req.query);

  if (!results.success) {
    throw new ValidationError("Invalid input");
  }

  const details = await getAllMenu(results.data);

  res.status(200).json(details);
}

export async function getMenuItem(req: Request, res: Response) {
  const result = get_menu_Item_schema.safeParse(req.params);

  if (!result.success) {
    throw new ValidationError("Invalid menu_id");
  }

  const details = await getMenuItemDetails(result.data.id);

  if (!details) {
    throw new CustomNotFoundError("Menu item not found");
  }

  res.status(200).json({
    menu: details,
  });
}

export async function updateMenu(req: Request, res: Response) {
  const result = update_menu_schema.safeParse({
    ...req.body,
    id: req.params.id,
  });

  if (!result.success) {
    throw new ValidationError("Invalid menu data");
  }

  const { id, ...updates } = result.data;

  const updated_menu = await update_menu(id, updates);

  if (!updated_menu) {
    throw new CustomNotFoundError("Menu item not found");
  }

  res.status(200).json({
    message: `${updated_menu.name} updated successfully`,
    menu: updated_menu,
  });
}

export async function deleteMenu(req: Request, res: Response) {
  const result = delete_menu_schema.safeParse(req.params);

  if (!result.success) {
    throw new ValidationError("Invalid menu ID");
  }

  const { id } = result.data;

  const menu = await delete_menu_item(id);

  if (!menu) {
    throw new CustomNotFoundError("Menu not found");
  }

  res.status(200).json({
    message: "Menu item deleted successfully",
  });
}
