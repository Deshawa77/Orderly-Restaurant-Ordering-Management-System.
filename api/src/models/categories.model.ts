
import { Schema, model, Types } from "mongoose";

export interface ICategory {
  _id: Types.ObjectId;
  name: string;
  description?: string;
  image?: string;
  is_active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categories_schema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    description: {
      type: String,
      required: false,
      trim: true,
      maxlength: 200,
    },
    image: {
      type: String,
      required: false,
      trim: true,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const Category = model<ICategory>("Category", categories_schema);
