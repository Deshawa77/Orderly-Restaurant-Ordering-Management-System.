import { Schema, model, Types } from "mongoose";

interface IPasswordResetToken {
  _id: string;
  user_id: Types.ObjectId;
  expires_at: Date;
  used_at: Date | null;
  created_at: Date;
}

const password_reset_token_schema = new Schema<IPasswordResetToken>(
  {
    _id: {
      type: String,
      required: true,
    },
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    expires_at: {
      type: Date,
      required: true,
    },
    used_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: false,
    },
  }
);

password_reset_token_schema.index(
  { user_id: 1 },
  { name: "password_reset_token_user_id" }
);

export const PasswordResetToken = model<IPasswordResetToken>(
  "PasswordResetToken",
  password_reset_token_schema
);
