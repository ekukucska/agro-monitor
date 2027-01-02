import { describe, expect, it } from "vitest";
import type { Crop } from "@/lib/crops";
import { addDays, dateRange } from "@/lib/dates";
import {
  calculateIrrigation,
  chooseAdvice,
  getKc,
  getSeasonEnd,
  getSoilLimits,
  nextDeficit,
  projectDeficit,
  type ProjectionDay,
} from "@/lib/irrigation";

const TAW = 110;
const RAW = 60;

// Five days with ETc 5.75. Rain is given as { day: [mm, probability] }.
function fiveDays(rain: Record<number, [number, number]> = {}): ProjectionDay[] {
  return [1, 2, 3, 4, 5].map((day) => ({
    etcMm: 5.75,
    rainMm: rain[day]?.[0] ?? 0,
    rainProbability: rain[day]?.[1] ?? 0,
  }));
}

function advise(deficit: number, days: ProjectionDay[]) {
  return chooseAdvice(deficit, RAW, projectDeficit(deficit, days, TAW));
}

describe("worked examples from the spec (deficit 40, RAW 60, ETc 5.75)", () => {
  it("without rain: 63 on day 4, so irrigate by day 4", () => {
    const projection = projectDeficit(40, fiveDays(), TAW);
    expect(projection[2].dry).toBeCloseTo(57.25);
    expect(projection[3].dry).toBeCloseTo(63);
    expect(advise(40, fiveDays())).toEqual({
      action: "irrigate-by",
      day: 4,
      mm: 63,
    });
  });

  it("25 mm of likely rain on day 3: wait for rain", () => {
    const days = fiveDays({ 3: [25, 80] });
    const projection = projectDeficit(40, days, TAW);
    expect(projection[2].likely).toBeCloseTo(37.25);
    expect(projection[4].likely).toBeCloseTo(48.75);
    expect(advise(40, days)).toEqual({ action: "wait-for-rain" });
  });
});

describe("advice", () => {
  it("no need when the deficit stays below the limit without rain", () => {
    expect(advise(10, fiveDays())).toEqual({ action: "no-need" });
  });

  it("no need when the deficit only reaches the limit", () => {
    expect(chooseAdvice(60, 60, [{ dry: 60, likely: 60 }])).toEqual({
      action: "no-need",
    });
  });

  it("irrigate now when above the limit and no rain is coming", () => {
    expect(advise(70, fiveDays())).toEqual({ action: "irrigate-now", mm: 70 });
  });

  it("wait when above the limit and rain is enough within 2 days", () => {
    expect(advise(70, fiveDays({ 2: [40, 90] }))).toEqual({
      action: "wait-for-rain",
    });
  });

  it("irrigate now when the rain comes only on day 3", () => {
    expect(advise(70, fiveDays({ 3: [40, 90] })).action).toBe("irrigate-now");
  });

  it("counts rain from a probability of 60%, but not 59%", () => {
    expect(advise(40, fiveDays({ 3: [25, 60] })).action).toBe("wait-for-rain");
    expect(advise(40, fiveDays({ 3: [25, 59] })).action).toBe("irrigate-by");
  });
});

describe("Kc", () => {
  it.each<[string, Crop, number, number]>([
    ["first day", "maize", 1, 0.3],
    ["end of the initial stage", "maize", 30, 0.3],
    ["halfway through development", "maize", 50, 0.75],
    ["start of mid-season", "maize", 71, 1.2],
    ["end of mid-season", "maize", 120, 1.2],
    ["halfway through the late stage", "maize", 135, 0.9],
    ["last day", "maize", 150, 0.6],
    ["wheat, initial", "wheat", 150, 0.4],
    ["wheat, development", "wheat", 180, 0.775],
    ["wheat, mid-season", "wheat", 230, 1.15],
    ["wheat, last day", "wheat", 270, 0.3],
    ["sunflower, initial", "sunflower", 25, 0.35],
    ["sunflower, mid-season", "sunflower", 80, 1.1],
    ["sunflower, last day", "sunflower", 130, 0.35],
  ])("%s", (_name, crop, day, expected) => {
    expect(getKc(crop, day)).toBeCloseTo(expected);
  });

  it("does not exist outside the season", () => {
    expect(getKc("maize", 0)).toBeNull();
    expect(getKc("maize", 151)).toBeNull();
  });
});

describe("daily balance", () => {
  it("counts 80% of the rain", () => {
    expect(nextDeficit(30, { etcMm: 5, rainMm: 10 }, TAW)).toBeCloseTo(27);
  });

  it("subtracts irrigation in full", () => {
    const day = { etcMm: 5, rainMm: 0, irrigationMm: 20 };
    expect(nextDeficit(30, day, TAW)).toBeCloseTo(15);
  });

  it("never goes below 0 or above TAW", () => {
    expect(nextDeficit(5, { etcMm: 5, rainMm: 100 }, TAW)).toBe(0);
    expect(nextDeficit(108, { etcMm: 5, rainMm: 0 }, TAW)).toBe(TAW);
  });

  it("calculates TAW and RAW from the crop and soil", () => {
    expect(getSoilLimits("wheat", "loam").taw).toBeCloseTo(225);
    expect(getSoilLimits("wheat", "loam").raw).toBeCloseTo(123.75);
  });
});

describe("whole calculation", () => {
  const plantingDate = "2026-04-20";
  const today = "2026-04-29"; // day 10, Kc 0.3

  // ET0 of 10 mm and Kc 0.3 give an ETc of 3 mm per day.
  const input = {
    crop: "maize" as const,
    soil: "loam" as const,
    plantingDate,
    today,
    weather: dateRange(plantingDate, addDays(today, 5)).map((date) => ({
      date,
      rainMm: 0,
      et0Mm: 10,
      rainProbability: 0,
    })),
    irrigations: [] as { date: string; mm: number }[],
  };

  function deficitOf(changes: Partial<typeof input>) {
    const result = calculateIrrigation({ ...input, ...changes });
    if (result.status !== "ok") throw new Error(result.status);
    return result.deficit;
  }

  it("adds up the days from planting to today", () => {
    const result = calculateIrrigation(input);
    expect(result).toMatchObject({ status: "ok", advice: { action: "no-need" } });
    expect(deficitOf({})).toBeCloseTo(30);
    if (result.status === "ok") {
      expect(result.projection).toHaveLength(5);
      expect(result.projection[4].date).toBe("2026-05-04");
      expect(result.projection[4].dry).toBeCloseTo(45);
    }
  });

  it("includes rain", () => {
    const weather = input.weather.map((day) =>
      day.date === "2026-04-28" ? { ...day, rainMm: 10 } : day,
    );
    expect(deficitOf({ weather })).toBeCloseTo(22);
  });

  it("adds several irrigations on one day and ignores other dates", () => {
    const irrigations = [
      { date: "2026-04-28", mm: 5 },
      { date: "2026-04-28", mm: 7 },
      { date: "2026-04-01", mm: 50 }, // before planting
    ];
    expect(deficitOf({ irrigations })).toBeCloseTo(18);
  });

  it("is out of season before planting and after the last day", () => {
    const seasonEnd = getSeasonEnd("maize", plantingDate);
    expect(seasonEnd).toBe("2026-09-16");
    for (const date of ["2026-04-19", addDays(seasonEnd, 1)]) {
      expect(calculateIrrigation({ ...input, today: date })).toEqual({
        status: "out-of-season",
      });
    }
  });

  it("stops the projection at the end of the season", () => {
    const seasonEnd = getSeasonEnd("maize", plantingDate);
    const weather = dateRange(plantingDate, seasonEnd).map((date) => ({
      ...input.weather[0],
      date,
    }));
    const result = calculateIrrigation({
      ...input,
      weather,
      today: addDays(seasonEnd, -2),
    });
    expect(result.status === "ok" && result.projection.length).toBe(2);
  });

  it("reports days without data instead of using zero", () => {
    const weather = input.weather
      .filter((day) => day.date !== "2026-04-22")
      .map((day) => {
        if (day.date === "2026-04-25") return { ...day, rainMm: null };
        if (day.date === "2026-05-01") return { ...day, rainProbability: null };
        return day;
      });
    expect(calculateIrrigation({ ...input, weather })).toEqual({
      status: "missing-data",
      dates: ["2026-04-22", "2026-04-25", "2026-05-01"],
    });
  });
});
