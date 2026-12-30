import { describe, expect, it } from "vitest";
import { validateIrrigationInput } from "@/lib/irrigation-input";

function validate(date: string, mm: string) {
  const formData = new FormData();
  formData.set("date", date);
  formData.set("mm", mm);
  return validateIrrigationInput(formData, "2026-04-20", "2026-07-15");
}

describe("validateIrrigationInput", () => {
  it.each([
    ["2026-04-20", "0.1"],
    ["2026-07-15", "200"],
  ])("accepts %s with %s mm", (date, mm) => {
    expect(validate(date, mm).errors).toBeUndefined();
  });

  it.each(["2026-04-19", "2026-07-16", "2026-06-31", "", "today"])(
    "refuses the date '%s'",
    (date) => expect(validate(date, "20").errors?.date).toBeDefined(),
  );

  it.each(["0", "-5", "200.1", "", "abc", "1e2", "Infinity"])(
    "refuses the amount '%s'",
    (mm) => expect(validate("2026-06-01", mm).errors?.mm).toBeDefined(),
  );
});
