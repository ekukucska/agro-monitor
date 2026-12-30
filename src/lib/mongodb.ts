import mongoose from "mongoose";

// Connects Mongoose to MongoDB. Safe to call before every query:
// Mongoose does nothing if it is already connected.
export async function dbConnect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is missing from .env.local");
  }
  await mongoose.connect(uri);
}
