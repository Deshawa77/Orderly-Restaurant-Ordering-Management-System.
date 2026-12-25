import { Order } from "../../models/orders.model.js";
import { User } from "../../models/users.model.js";
import { CreateOrderInput } from "./orders.validation.js";
import { CustomNotFoundError } from "../../errors/CustomNotFoundError.js";
import { BadRequestError } from "../../errors/BadRequestError.js";

export async function create_order(user_id: string, order_info: CreateOrderInput) {
  const user = await User.findById(user_id);

  if (!user) {
    throw new CustomNotFoundError("User not found");
  }

  if (!user.is_active) {
    throw new BadRequestError("Inactive users cannot place orders");
  }

  const order = new Order({
    user_id,
    order_info,
  });

  await order.save();

  return order;
}
