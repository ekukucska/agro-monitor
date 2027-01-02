import mongoose, { Schema, type Model, type Types } from "mongoose";

export type WeatherDocument = {
  fieldId: Types.ObjectId;
  date: Date;
  rainMm: number | null; // null means "no data"
  et0Mm: number | null;
  rainProbability: number | null;
  isForecast: boolean;
  fetchedAt: Date;
};

const weatherSchema = new Schema<WeatherDocument>(
  {
    fieldId: { type: Schema.Types.ObjectId, ref: "Field", required: true },
    date: { type: Date, required: true },
    rainMm: { type: Number, default: null },
    et0Mm: { type: Number, default: null },
    rainProbability: { type: Number, default: null },
    isForecast: { type: Boolean, required: true },
    fetchedAt: { type: Date, required: true },
  },
  { collection: "weatherDaily" },
);
weatherSchema.index({ fieldId: 1, date: 1 }, { unique: true });

const WeatherDaily: Model<WeatherDocument> =
  mongoose.models.WeatherDaily ??
  mongoose.model<WeatherDocument>("WeatherDaily", weatherSchema);

export default WeatherDaily;
