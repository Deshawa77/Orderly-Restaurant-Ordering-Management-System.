import { env } from "./env.js";
import mongoose, { mongo } from "mongoose";

export async function connectDB() {
  try {
    await mongoose.connect(env.MONGODB_URI);

    console.log("connected to the database successfully")
  } catch (error) {
      console.error("MongoDB connection failed:", error);
      throw error;
    }
}
