import { User } from "../../models/users.model.js";
import { Cart } from "../../models/cart.model.js";
import { Menu } from "../../models/menu.model.js";
import type { IMenuItem } from "../../models/menu.model.js";
import type { ICategory } from "../../models/categories.model.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { Types } from "mongoose";

export async function get_cart(user_id: string) {
  let total_amount = 0;

  const user = await User.findById(user_id);

  if (!user) {
    throw new CustomNotFoundError("User not found");
  }

  if (!user.is_active) {
    throw new BadRequestError("Your account is inactive");
  }

  const cart = await Cart.findOne({ user: user_id }).populate<{
    items: Array<{
      menu_item:
        | (Omit<IMenuItem, "category"> & {
            category: Pick<ICategory, "is_active"> | null;
          })
        | null;
      quantity: number;
    }>;
  }>({
    path: "items.menu_item",
    populate: {
      path: "category",
      select: "is_active",
    },
  });

  if (!cart) {
    return {
      items: [],
      total_amount: 0,
    };
  }

  const items = [];

  for (const item of cart.items) {
    const menu_item = item.menu_item;

    const is_available =
      menu_item !== null &&
      menu_item.is_available &&
      menu_item.category !== null &&
      menu_item.category.is_active;

    if (is_available) {
      total_amount += item.quantity * menu_item.price;
    }

    items.push({
      menu_item,
      quantity: item.quantity,
      is_available,
    });
  }

  return {
    items,
    total_amount,
  };
}

export async function add_to_cart( user_id: string, menu_item_id: string, quantity: number) {
  const user = await User.findById(user_id);

  if (!user) {
    throw new CustomNotFoundError("User not found");
  }

  if (!user.is_active) {
    throw new BadRequestError("Your account is inactive");
  }

  const menu_item = await Menu.findById(menu_item_id).populate<{
    category: { is_active: boolean } | null;
  }>("category", "is_active");

  if (!menu_item) {
    throw new CustomNotFoundError("Menu item not found");
  }

  if (!menu_item.is_available) {
    throw new BadRequestError("This menu item is currently unavailable");
  }

  if (!menu_item.category || !menu_item.category.is_active) {
    throw new BadRequestError("This menu item's category is unavailable");
  }

  let cart = await Cart.findOne({ user: user_id });

  if (!cart) {
    cart = new Cart({
      user: user_id,
      items: [
        {
          menu_item: menu_item_id,
          quantity,
        },
      ],
    });

    await cart.save();

    return cart;
  }

  const existing_item = cart.items.find(
    (item) => item.menu_item.toString() === menu_item_id
  );

  if (existing_item) {
    const new_quantity = existing_item.quantity + quantity;

    if (new_quantity > 50) {
      throw new BadRequestError("Maximum quantity per item is 50");
    }

    existing_item.quantity = new_quantity;
  } else {
    cart.items.push({
      menu_item: new Types.ObjectId(menu_item_id),
      quantity,
    });
  }

  await cart.save();

  return cart;
}

export async function update_cart_item(user_id: string, menu_item_id: string, quantity: number) {

  const user = await User.findById(user_id);

  if (!user) {
    throw new CustomNotFoundError("User not found");
  }

  if (!user.is_active) {
    throw new BadRequestError("Your account is inactive");
  }

  const menu_item = await Menu.findById(menu_item_id).populate<{
    category: { is_active: boolean } | null;
  }>("category", "is_active");

  if (!menu_item) {
    throw new CustomNotFoundError("Menu item not found");
  }

  if (!menu_item.is_available) {
    throw new BadRequestError("This menu item is currently unavailable");
  }

  if (!menu_item.category || !menu_item.category.is_active) {
    throw new BadRequestError("This menu item's category is unavailable");
  }

  const cart = await Cart.findOne({ user: user_id });

  if (!cart) {
    throw new CustomNotFoundError("Cart not found");
  }

  const existing_item = cart.items.find(
    (item) => item.menu_item.toString() === menu_item_id
  );

  if (!existing_item) {
    throw new CustomNotFoundError("Item not found in cart");
  }

  existing_item.quantity = quantity;

  await cart.save();

  return cart;
}

export async function remove_cart_item(user_id: string, menu_item_id: string) {
  const user = await User.findById(user_id);

  if (!user) {
    throw new CustomNotFoundError("User not found");
  }

  if (!user.is_active) {
    throw new BadRequestError("Your account is inactive");
  }

  const menu_item = await Menu.findById(menu_item_id).populate<{
    category: { is_active: boolean } | null;
  }>("category", "is_active");

  if (!menu_item) {
    throw new CustomNotFoundError("Menu item not found");
  }

  if (!menu_item.is_available) {
    throw new BadRequestError("This menu item is currently unavailable");
  }

  if (!menu_item.category || !menu_item.category.is_active) {
    throw new BadRequestError("This menu item's category is unavailable");
  }

  const cart = await Cart.findOneAndUpdate(
    { user: user_id },
    {
      $pull: {
        items: { menu_item: new Types.ObjectId(menu_item_id) },
      },
    },
    { new: true }
  );

  if (!cart) {
    throw new CustomNotFoundError("Cart not found");
  }

  return cart;
}

export async function clear_cart(user_id: string) {
  const user = await User.findById(user_id);

  if (!user) {
    throw new CustomNotFoundError("User not found");
  }

  if (!user.is_active) {
    throw new BadRequestError("Your account is inactive");
  }

  const cart = await Cart.findOne({ user: user_id });

  if (!cart) {
    throw new CustomNotFoundError("Cart not found");
  }

  cart.items = [];

  await cart.save();

  return cart;
}
