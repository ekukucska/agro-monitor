// Rules for the satellite readings. This module is pure: it uses no database,
// network or system clock. The caller passes in "today".
import type { Crop } from "@/lib/crops";
import { getLateStageStart } from "@/lib/irrigation";

export const MIN_CLEAR_PERCENT = 60;
const WARNING_DROP = 0.1;

export type Reading = { date: string; ndviMean: number; clearPercent: number };

// The readings that can be trusted, oldest first. Later ones than "today" are
// left out, because a demo field has a "today" in the past.
export function getClearReadings<T extends Reading>(
  readings: T[],
  today: string,
) {
  return readings
    .filter(
      (reading) =>
        reading.date <= today && reading.clearPercent >= MIN_CLEAR_PERCENT,
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Compares the latest clear reading with the one before it. Returns both if
// NDVI dropped enough for the "Inspect the field" warning, otherwise null.
export function findNdviDrop(input: {
  crop: Crop;
  plantingDate: string;
  today: string;
  readings: Reading[];
}) {
  const { crop, plantingDate, today, readings } = input;
  // Readings from before planting show something else than this crop.
  const [previous, latest] = getClearReadings(readings, today)
    .filter((reading) => reading.date >= plantingDate)
    .slice(-2);
  if (!latest) return null;

  // In the late stage the crop ripens, so a drop is normal.
  if (latest.date >= getLateStageStart(crop, plantingDate)) return null;

  // Rounding removes tiny errors: 0.75 - 0.65 gives 0.0999999…
  const drop = Number((previous.ndviMean - latest.ndviMean).toFixed(4));
  return drop >= WARNING_DROP ? { previous, latest, drop } : null;
}
