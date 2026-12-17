import { Schema, model, Types } from "mongoose";
import { UserRole } from "../modules/users/user.types.js";

interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password?: string;
  google_id?: string;
  profile_picture?: string;
  email_verified: boolean;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

const user_schema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: false,
    },
    google_id: {
      type: String,
      required: false,
      unique: true,
      sparse: true,
    },
    profile_picture: {
      type: String,
      required: false,
    },
    email_verified: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: ["CUSTOMER", "ADMIN", "KITCHEN_STAFF", "STAFF"],
      default: "CUSTOMER",
    },
  },
  {
    timestamps: true,
  }
);

export const User = model<IUser>("User", user_schema);
