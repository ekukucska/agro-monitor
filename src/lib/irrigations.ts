// The irrigation log. Every function first checks that the field belongs to
// the logged-in user.
import { dbConnect } from "@/lib/mongodb";
import { toText } from "@/lib/dates";
import { getField, isId } from "@/lib/fields";
import type { IrrigationInput } from "@/lib/irrigation-input";
import Irrigation from "@/models/Irrigation";

export async function listIrrigations(userId: string, fieldId: string) {
  if (!(await getField(userId, fieldId))) return [];
  await dbConnect();
  const entries = await Irrigation.find({ fieldId })
    .sort({ date: -1, _id: -1 })
    .lean();
  return entries.map((entry) => ({
    id: entry._id.toString(),
    date: toText(entry.date),
    mm: entry.mm,
  }));
}

export type IrrigationView = Awaited<ReturnType<typeof listIrrigations>>[number];

// Returns false if this user has no such field.
export async function addIrrigation(
  userId: string,
  fieldId: string,
  input: IrrigationInput,
) {
  if (!(await getField(userId, fieldId))) return false;
  await dbConnect();
  await Irrigation.create({ ...input, fieldId });
  return true;
}

// Returns false if this user has no such field or the field no such entry.
export async function deleteIrrigation(
  userId: string,
  fieldId: string,
  id: string,
) {
  if (!isId(id) || !(await getField(userId, fieldId))) return false;
  await dbConnect();
  const result = await Irrigation.deleteOne({ _id: id, fieldId });
  return result.deletedCount === 1;
}
