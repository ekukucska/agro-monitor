import mongoose, { Schema, type Model } from "mongoose";
import type { FieldInput } from "@/lib/field-input";
import { crops, soils } from "@/lib/crops";

export type FieldDocument = FieldInput & {
  userId: string;
  isDemo: boolean;
  demoToday: Date | null; // the fixed "today" of a demo field
};

const fieldSchema = new Schema<FieldDocument>({
  userId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  geometry: {
    type: { type: String, enum: ["Polygon"], required: true },
    coordinates: { type: [[[Number]]], required: true }, // [lng, lat]
  },
  areaHa: { type: Number, required: true },
  crop: { type: String, enum: Object.keys(crops), required: true },
  soil: { type: String, enum: Object.keys(soils), required: true },
  plantingDate: { type: Date, required: true },
  isDemo: { type: Boolean, default: false },
  demoToday: { type: Date, default: null },
});

// Reuse the model when the development server reloads this file.
const Field: Model<FieldDocument> =
  mongoose.models.Field ?? mongoose.model<FieldDocument>("Field", fieldSchema);

export default Field;
