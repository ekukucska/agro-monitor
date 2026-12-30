import { describe, expect, it } from "vitest";
import { addDays, dateRange } from "@/lib/dates";
import { getNeededDates, joinDays } from "@/lib/open-meteo";

describe("joinDays", () => {
  const archive = {
    daily: {
      time: ["2026-05-01", "2026-05-02"],
      precipitation_sum: [1, null],
      et0_fao_evapotranspiration: [3, 4],
    },
  };
  const forecast = {
    daily: {
      time: ["2026-05-03", "2026-05-05"],
      precipitation_sum: [0, 6],
      et0_fao_evapotranspiration: [5, 2],
      precipitation_probability_max: [10, 90],
    },
  };
  const dates = dateRange("2026-05-01", "2026-05-05");
  const days = joinDays(dates, [archive, forecast]);

  it("returns every date once, in order", () => {
    expect(days.map((day) => day.date)).toEqual(dates);
  });

  it("keeps a real zero but marks missing values as null", () => {
    expect(days[2].rainMm).toBe(0);
    expect(days[1].rainMm).toBeNull(); // null in the response
    expect(days[3]).toEqual({
      date: "2026-05-04", // not in any response
      rainMm: null,
      et0Mm: null,
      rainProbability: null,
    });
  });
});

describe("getNeededDates", () => {
  const today = "2026-07-15";

  it("starts at planting in season and ends 7 days ahead", () => {
    const dates = getNeededDates("2026-04-20", "2026-09-16", today);
    expect(dates[0]).toBe("2026-04-20");
    expect(dates.at(-1)).toBe("2026-07-22");
  });

  it("always includes the last 7 days", () => {
    expect(getNeededDates("2026-07-14", "2026-12-10", today)[0]).toBe("2026-07-08");
    expect(getNeededDates("2025-04-20", "2025-09-16", today)[0]).toBe("2026-07-08");
  });
});

describe("dateRange", () => {
  it("has no gaps or duplicates when the clocks change", () => {
    const dates = dateRange("2026-03-27", "2026-03-31");
    expect(dates).toEqual([
      "2026-03-27",
      "2026-03-28",
      "2026-03-29",
      "2026-03-30",
      "2026-03-31",
    ]);
    expect(addDays("2026-10-25", 1)).toBe("2026-10-26");
  });
});
