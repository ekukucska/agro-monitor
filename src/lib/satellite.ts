// Loads the saved satellite readings of a field.
import { dbConnect } from "@/lib/mongodb";
import { toText } from "@/lib/dates";
import { getField } from "@/lib/fields";
import SatelliteReading from "@/models/SatelliteReading";

// Returns an empty list if this user has no such field.
export async function listReadings(userId: string, fieldId: string) {
  if (!(await getField(userId, fieldId))) return [];
  await dbConnect();
  const readings = await SatelliteReading.find({ fieldId })
    .sort({ date: 1 })
    .lean();
  return readings.map((reading) => ({
    date: toText(reading.date),
    ndviMean: reading.ndviMean,
    clearPercent: reading.clearPercent,
    source: reading.source,
  }));
}
