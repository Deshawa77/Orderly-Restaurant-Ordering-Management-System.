
import { Schema, model, Types } from "mongoose";

export interface IOrder {
  _id: Types.ObjectId;
  user: Types.ObjectId;

  items: {
    menu_item: Types.ObjectId;
    name: string;
    price: number;
    quantity: number;
    subtotal: number;
  }[];

  total_amount: number;

  order_type: "DELIVERY" | "PICKUP";

  delivery_address?: {
    address: string;
    city: string;
    postal_code?: string;
  };

  status:
    | "PENDING"
    | "CONFIRMED"
    | "PREPARING"
    | "READY"
    | "OUT_FOR_DELIVERY"
    | "DELIVERED"
    | "CANCELLED";

  notes?: string;

  createdAt: Date;
  updatedAt: Date;
}

const order_item_schema = new Schema(
  {
    menu_item: {
      type: Schema.Types.ObjectId,
      ref: "Menu",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be a whole number",
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const delivery_address_schema = new Schema(
  {
    address: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    postal_code: {
      type: String,
      required: false,
      trim: true,
    },
  },
  { _id: false }
);

const orders_schema = new Schema<IOrder>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    items: {
      type: [order_item_schema],
      required: true,
      validate: {
        validator: (items: IOrder["items"]) => items.length > 0,
        message: "An order must contain at least one item",
      },
    },

    total_amount: {
      type: Number,
      required: true,
      min: 0,
    },

    order_type: {
      type: String,
      enum: ["DELIVERY", "PICKUP"],
      required: true,
    },

    delivery_address: {
      type: delivery_address_schema,
      required: function (this: IOrder) {
        return this.order_type === "DELIVERY";
      },
    },

    status: {
      type: String,
      enum: [
        "PENDING",
        "CONFIRMED",
        "PREPARING",
        "READY",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
        "CANCELLED",
      ],
      default: "PENDING",
      required: true,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      required: false,
    },
  },
  { timestamps: true }
);

export const Order = model<IOrder>("Order", orders_schema);
