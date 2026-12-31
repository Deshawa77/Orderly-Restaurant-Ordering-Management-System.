import { Schema, model, Types } from "mongoose";

export const DELIVERY_STATUSES = [
  "PENDING", // waiting for a rider
  "ASSIGNED", // a rider is going to the restaurant
  "PICKED_UP", // the rider has the order and is going to the customer
  "DELIVERED",
  "CANCELLED",
] as const;

// A rider can only have one delivery in these statuses at a time.
export const ACTIVE_DELIVERY_STATUSES = ["ASSIGNED", "PICKED_UP"] as const;

export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export interface ICoordinates {
  latitude: number;
  longitude: number;
}

export interface IDeliveryPlace extends ICoordinates {
  address: string;
}

export interface IDeliveryRoute {
  destination: "RESTAURANT" | "CUSTOMER";
  distance_meters: number;
  duration_seconds: number;
  polyline?: string; // encoded road line for the map, missing for estimates
  is_estimate: boolean;
  updated_at: Date;
}

export interface IDelivery {
  _id: Types.ObjectId;
  order: Types.ObjectId;
  customer: Types.ObjectId;
  rider?: Types.ObjectId;
  status: DeliveryStatus;
  pickup: IDeliveryPlace;
  dropoff: IDeliveryPlace;
  rider_location?: ICoordinates & { updated_at: Date };
  route?: IDeliveryRoute;
  assigned_at?: Date;
  picked_up_at?: Date;
  delivered_at?: Date;
  cancelled_at?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const latitude = {
  type: Number,
  required: true,
  min: -90,
  max: 90,
};

const longitude = {
  type: Number,
  required: true,
  min: -180,
  max: 180,
};

const place_schema = new Schema(
  {
    address: {
      type: String,
      required: true,
      trim: true,
    },
    latitude,
    longitude,
  },
  { _id: false }
);

const rider_location_schema = new Schema(
  {
    latitude,
    longitude,
    updated_at: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const route_schema = new Schema(
  {
    destination: {
      type: String,
      enum: ["RESTAURANT", "CUSTOMER"],
      required: true,
    },
    distance_meters: {
      type: Number,
      required: true,
      min: 0,
    },
    duration_seconds: {
      type: Number,
      required: true,
      min: 0,
    },
    polyline: {
      type: String,
      required: false,
    },
    is_estimate: {
      type: Boolean,
      required: true,
    },
    updated_at: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const delivery_schema = new Schema<IDelivery>(
  {
    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    rider: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    status: {
      type: String,
      enum: DELIVERY_STATUSES,
      default: "PENDING",
      required: true,
    },
    pickup: {
      type: place_schema,
      required: true,
    },
    dropoff: {
      type: place_schema,
      required: true,
    },
    rider_location: {
      type: rider_location_schema,
      required: false,
    },
    route: {
      type: route_schema,
      required: false,
    },
    assigned_at: Date,
    picked_up_at: Date,
    delivered_at: Date,
    cancelled_at: Date,
  },
  { timestamps: true }
);

// One delivery per order.
delivery_schema.index({ order: 1 }, { unique: true });

// One active delivery per rider, even if two requests arrive together.
delivery_schema.index(
  { rider: 1 },
  {
    name: "one_active_delivery_per_rider",
    unique: true,
    partialFilterExpression: {
      status: { $in: [...ACTIVE_DELIVERY_STATUSES] },
    },
  }
);

delivery_schema.index({ status: 1, createdAt: 1 });

export const Delivery = model<IDelivery>("Delivery", delivery_schema);
