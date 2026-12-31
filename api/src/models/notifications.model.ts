import { Schema, model, Types } from "mongoose";

export enum NotificationType {
  ORDER_CONFIRMED = "ORDER_CONFIRMED",
  ORDER_PREPARING = "ORDER_PREPARING",
  ORDER_READY = "ORDER_READY",
  ORDER_OUT_FOR_DELIVERY = "ORDER_OUT_FOR_DELIVERY",
  ORDER_DELIVERED = "ORDER_DELIVERED",
  ORDER_CANCELLED = "ORDER_CANCELLED",
}

export interface INotification {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  order: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  read_at?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notification_schema = new Schema<INotification>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },

    type: {
      type: String,
      enum: Object.values(NotificationType),
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    is_read: {
      type: Boolean,
      default: false,
    },

    read_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

notification_schema.index({ user: 1, createdAt: -1 });
notification_schema.index({ user: 1, is_read: 1 });

export const Notification = model<INotification>(
  "Notification",
  notification_schema
);
