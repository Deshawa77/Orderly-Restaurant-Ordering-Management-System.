import { Request, Response } from "express";
import { create_menu_schema, get_menu_schema } from "./menu.validation.js";
import { ValidationError } from "../../errors/ValidationError.js";
import { createMenu, getAllMenu } from "./menu.service.js";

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
}
