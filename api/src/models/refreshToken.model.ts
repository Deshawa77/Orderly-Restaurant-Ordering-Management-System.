import { Schema, model, Types } from "mongoose";

interface IRefreshToken {
  _id: string;
  created_at: Date;
  updated_at: Date;
  user_id: Types.ObjectId;
  expires_at: Date;
  revoked_at: Date | null;
  last_activity_at: Date;
}

const refresh_token_schema = new Schema<IRefreshToken>(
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
    revoked_at: {
      type: Date,
      default: null,
    },
    last_activity_at: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

refresh_token_schema.index(
  { user_id: 1 },
  { name: "refresh_token_user_id" }
);

export const RefreshToken = model<IRefreshToken>(
  "RefreshToken",
  refresh_token_schema
);
/*Mongoose's ref: "User" does not automatically delete refresh tokens when their user is deleted. It only establishes a reference.

You'll need to implement that behaviour yourself, for example, by deleting the user's refresh tokens in your user-deletion service. */
