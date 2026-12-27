import { Schema, model, Types } from "mongoose";

export interface IMenuItem {
  _id: Types.ObjectId;
  name: string;
  description: string;
  price: number;
  category: Types.ObjectId;
  image?: string;
  is_available: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const menu_schema = new Schema<IMenuItem>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    price: {
      type: Number,
      required: true,
      validate: {
            validator: (value: number) => typeof value === "number" && Number.isFinite(value) && value > 0,
            message: "Price must be a positive number",
          },
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    image: {
      type: String,
      required: false,
      trim: true,
    },
    is_available: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const Menu = model<IMenuItem>("Menu", menu_schema);
