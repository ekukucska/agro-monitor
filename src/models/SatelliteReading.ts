import mongoose, { Schema, type Model, type Types } from "mongoose";

export type SatelliteReadingDocument = {
  fieldId: Types.ObjectId;
  date: Date;
  ndviMean: number;
  clearPercent: number;
  source: "copernicus" | "demo";
};

const readingSchema = new Schema<SatelliteReadingDocument>(
  {
    fieldId: { type: Schema.Types.ObjectId, ref: "Field", required: true },
    date: { type: Date, required: true },
    ndviMean: { type: Number, required: true },
    clearPercent: { type: Number, required: true },
    source: { type: String, enum: ["copernicus", "demo"], required: true },
  },
  { collection: "satelliteReadings" },
);
readingSchema.index({ fieldId: 1, date: 1 }, { unique: true });

const SatelliteReading: Model<SatelliteReadingDocument> =
  mongoose.models.SatelliteReading ??
  mongoose.model<SatelliteReadingDocument>("SatelliteReading", readingSchema);

export default SatelliteReading;
