import { describe, expect, it } from "vitest";
import { findNdviDrop, getClearReadings, type Reading } from "@/lib/ndvi";

const reading = (date: string, ndviMean: number, clearPercent = 90): Reading => ({
  date,
  ndviMean,
  clearPercent,
});

// Maize planted on 2026-04-20: the late stage starts on 2026-08-18.
const check = (readings: Reading[], today = "2026-09-30") =>
  findNdviDrop({ crop: "maize", plantingDate: "2026-04-20", today, readings });

describe("findNdviDrop", () => {
  it("warns about a drop of more than 0.10", () => {
    const result = check([reading("2026-06-01", 0.61), reading("2026-06-10", 0.47)]);
    expect(result).toMatchObject({
      previous: { date: "2026-06-01" },
      latest: { date: "2026-06-10" },
      drop: 0.14,
    });
  });

  it("warns about a drop of exactly 0.10", () => {
    expect(check([reading("2026-06-01", 0.75), reading("2026-06-10", 0.65)])?.drop).toBe(0.1);
  });

  it("does not warn about a smaller drop or a rise", () => {
    expect(check([reading("2026-06-01", 0.75), reading("2026-06-10", 0.66)])).toBeNull();
    expect(check([reading("2026-06-01", 0.5), reading("2026-06-10", 0.7)])).toBeNull();
  });

  it("needs two readings", () => {
    expect(check([])).toBeNull();
    expect(check([reading("2026-06-01", 0.6)])).toBeNull();
  });

  it("does not warn about an old drop after NDVI has settled", () => {
    const readings = [
      reading("2026-06-01", 0.7),
      reading("2026-06-10", 0.5),
      reading("2026-06-20", 0.52),
    ];
    expect(check(readings)).toBeNull();
  });

  it("ignores readings after today", () => {
    const readings = [
      reading("2026-06-01", 0.6),
      reading("2026-06-10", 0.62),
      reading("2026-06-20", 0.4),
    ];
    expect(check(readings, "2026-06-19")).toBeNull();
    expect(check(readings, "2026-06-20")).not.toBeNull();
  });

  it("ignores cloudy readings and compares with the clear one before", () => {
    const cloudyLast = [
      reading("2026-06-01", 0.6),
      reading("2026-06-10", 0.62),
      reading("2026-06-20", 0.3, 59),
    ];
    expect(check(cloudyLast)).toBeNull();

    const cloudyBetween = [
      reading("2026-06-01", 0.7),
      reading("2026-06-10", 0.3, 20),
      reading("2026-06-20", 0.55, 60),
    ];
    expect(check(cloudyBetween)?.previous.date).toBe("2026-06-01");
  });

  it("does not warn from the first day of the late stage", () => {
    const before = reading("2026-08-05", 0.8);
    expect(check([before, reading("2026-08-17", 0.6)])).not.toBeNull();
    expect(check([before, reading("2026-08-18", 0.6)])).toBeNull();
  });

  it("does not compare with a reading from before planting", () => {
    expect(check([reading("2026-04-10", 0.6), reading("2026-04-28", 0.16)])).toBeNull();
  });
});

describe("getClearReadings", () => {
  it("sorts by date and does not change the input", () => {
    const readings = [reading("2026-06-10", 0.5), reading("2026-06-01", 0.4)];
    expect(getClearReadings(readings, "2026-06-30").map((r) => r.date)).toEqual([
      "2026-06-01",
      "2026-06-10",
    ]);
    expect(readings[0].date).toBe("2026-06-10");
  });
});
