import { parseDate, toText } from "@/lib/dates";
import { formatDate, formatMm } from "@/lib/format";

export const MAX_IRRIGATION_MM = 200;

export type IrrigationInput = { date: Date; mm: number };
export type IrrigationErrors = Partial<Record<"date" | "mm", string>>;

// Checks everything the browser sent for a new irrigation.
export function validateIrrigationInput(
  formData: FormData,
  plantingDate: string,
  today: string,
):
  | { data: IrrigationInput; errors?: undefined }
  | { errors: IrrigationErrors } {
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" ? value.trim() : "";
  };

  const errors: IrrigationErrors = {};
  const date = parseDate(text("date"));
  const mmText = text("mm");
  const mm = /^\d+(\.\d+)?$/.test(mmText) ? Number(mmText) : NaN;

  if (!date) {
    errors.date = "Enter a valid date.";
  } else if (toText(date) < plantingDate || toText(date) > today) {
    errors.date = `The date must be between planting (${formatDate(plantingDate)}) and today (${formatDate(today)}).`;
  }
  if (!(mm > 0 && mm <= MAX_IRRIGATION_MM)) {
    errors.mm = `Enter an amount above 0 and at most ${formatMm(MAX_IRRIGATION_MM)}.`;
  }

  if (!date || Object.keys(errors).length > 0) return { errors };
  return { data: { date, mm } };
}
