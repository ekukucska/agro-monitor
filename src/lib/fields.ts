// The only file that queries fields. Every function takes the logged-in
// user's id and filters by it, so nobody can reach another user's field.
import type { Types } from "mongoose";
import { dbConnect } from "@/lib/mongodb";
import { toText } from "@/lib/dates";
import type { FieldInput } from "@/lib/field-input";
import Field, { type FieldDocument } from "@/models/Field";
import Irrigation from "@/models/Irrigation";
import SatelliteReading from "@/models/SatelliteReading";
import WeatherDaily from "@/models/WeatherDaily";

// Ids come from the browser, so make sure they are plain id strings and not,
// for example, a MongoDB query object.
export const isId = (id: unknown) =>
  typeof id === "string" && /^[0-9a-f]{24}$/i.test(id);

// Plain values that are safe to pass to browser components.
function toView(field: FieldDocument & { _id: Types.ObjectId }) {
  return {
    id: field._id.toString(),
    name: field.name,
    crop: field.crop,
    soil: field.soil,
    plantingDate: toText(field.plantingDate),
    areaHa: field.areaHa,
    isDemo: field.isDemo,
    demoToday: field.demoToday ? toText(field.demoToday) : null,
    geometry: {
      type: field.geometry.type,
      coordinates: field.geometry.coordinates,
    },
  };
}

export type FieldView = ReturnType<typeof toView>;

export async function listFields(userId: string) {
  await dbConnect();
  const fields = await Field.find({ userId }).sort({ name: 1 }).lean();
  return fields.map(toView);
}

export async function getField(userId: string, id: string) {
  if (!isId(id)) return null;
  await dbConnect();
  const field = await Field.findOne({ _id: id, userId }).lean();
  return field && toView(field);
}

export async function createField(userId: string, input: FieldInput) {
  await dbConnect();
  const field = await Field.create({ ...input, userId });
  return field._id.toString();
}

// Returns false if this user has no such field.
export async function updateField(
  userId: string,
  id: string,
  input: FieldInput,
) {
  if (!isId(id)) return false;
  await dbConnect();
  // Returns the field as it was before the update.
  const old = await Field.findOneAndUpdate(
    { _id: id, userId },
    { $set: input },
    { runValidators: true },
  ).lean();
  if (!old) return false;

  // The saved weather no longer fits, so the field page downloads it again.
  // Demo fields never download anything, so they keep theirs.
  const outlineChanged =
    JSON.stringify(old.geometry.coordinates) !==
    JSON.stringify(input.geometry.coordinates);
  const plantingChanged =
    old.plantingDate.getTime() !== input.plantingDate.getTime();
  if (!old.isDemo && (outlineChanged || plantingChanged)) {
    await WeatherDaily.deleteMany({ fieldId: id });
  }
  return true;
}

// Returns false if this user has no such field.
export async function deleteField(userId: string, id: string) {
  if (!isId(id)) return false;
  await dbConnect();
  if (!(await Field.exists({ _id: id, userId }))) return false;
  // The field goes last: if a step fails, the user can delete it again.
  await WeatherDaily.deleteMany({ fieldId: id });
  await SatelliteReading.deleteMany({ fieldId: id });
  await Irrigation.deleteMany({ fieldId: id });
  const result = await Field.deleteOne({ _id: id, userId });
  return result.deletedCount === 1;
}
