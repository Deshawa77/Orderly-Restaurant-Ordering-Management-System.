
import { Schema, model, Types } from "mongoose";

interface ICartItem {
  menu_item: Types.ObjectId;
  quantity: number;
}

interface ICart {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  items: ICartItem[];
  createdAt: Date;
  updatedAt: Date;
}

const cart_item_schema = new Schema<ICartItem>({
  menu_item: {
    type: Schema.Types.ObjectId,
    ref: "Menu",
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, "Quantity must be at least 1"],
    max: [50, "Quantity cannot exceed 50"],
    validate: {
      validator: Number.isInteger,
      message: "Quantity must be an integer",
    },
  },
});

const cart_schema = new Schema<ICart>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [cart_item_schema],
      required: true,
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

cart_schema.index({ user: 1 }, { unique: true });

export const Cart = model<ICart>("Cart", cart_schema);
