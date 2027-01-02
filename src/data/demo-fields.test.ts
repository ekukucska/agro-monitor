// Runs the saved demo data through the real irrigation module.
import { describe, expect, it } from "vitest";
import { demoFields, type DemoField } from "@/data/demo-fields";
import { addDays, dateRange } from "@/lib/dates";
import { calculateIrrigation } from "@/lib/irrigation";
import { findNdviDrop } from "@/lib/ndvi";

function calculate(field: DemoField) {
  const result = calculateIrrigation(field);
  if (result.status !== "ok") throw new Error(`No advice: ${result.status}`);
  return result;
}

describe("demo fields", () => {
  it("shows irrigate", () => {
    const { advice, deficit, raw } = calculate(demoFields.irrigate);
    expect(advice.action).toBe("irrigate-now");
    expect(deficit).toBeCloseTo(91.5, 1);
    expect(raw).toBeCloseTo(82.5, 1);
  });

  it("shows wait for rain", () => {
    const { advice, deficit, raw } = calculate(demoFields.wait);
    expect(advice.action).toBe("wait-for-rain");
    expect(deficit).toBeCloseTo(67.7, 1);
    expect(raw).toBeCloseTo(81, 1);
  });

  it("shows no need", () => {
    const { advice, deficit, raw } = calculate(demoFields.noNeed);
    expect(advice.action).toBe("no-need");
    expect(deficit).toBeCloseTo(42.4, 1);
    expect(raw).toBeCloseTo(99, 1);
  });

  it("shows the NDVI warning on exactly one field", () => {
    expect(findNdviDrop(demoFields.irrigate)).toBeNull();
    expect(findNdviDrop(demoFields.wait)).toBeNull();
    expect(findNdviDrop(demoFields.noNeed)?.drop).toBe(0.14);
  });

  it.each(Object.values(demoFields))(
    "has weather from planting to 7 days after today: $name",
    ({ weather, plantingDate, today }) => {
      expect(weather.map((day) => day.date)).toEqual(
        dateRange(plantingDate, addDays(today, 7)),
      );
    },
  );
});
