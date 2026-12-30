import mongoose, { Schema, type Model, type Types } from "mongoose";

export type IrrigationDocument = {
  fieldId: Types.ObjectId;
  date: Date;
  mm: number;
};

const irrigationSchema = new Schema<IrrigationDocument>({
  fieldId: { type: Schema.Types.ObjectId, ref: "Field", required: true, index: true },
  date: { type: Date, required: true },
  mm: { type: Number, required: true },
});

const Irrigation: Model<IrrigationDocument> =
  mongoose.models.Irrigation ??
  mongoose.model<IrrigationDocument>("Irrigation", irrigationSchema);

export default Irrigation;
