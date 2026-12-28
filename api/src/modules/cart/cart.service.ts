import { User } from "../../models/users.model.js";
import { Cart } from "../../models/cart.model.js";
import type { IMenuItem } from "../../models/menu.model.js";
import type { ICategory } from "../../models/categories.model.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";
import { BadRequestError } from "../../errors/BadRequestError.js";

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
