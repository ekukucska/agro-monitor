// Simplified FAO-56 water balance. This module is pure: it uses no database,
// network or system clock. The caller passes in "today".
import { cropValues, soilWater, type Crop, type Soil } from "@/lib/crops";
import { addDays, dateRange } from "@/lib/dates";

const EFFECTIVE_RAIN = 0.8;
const LIKELY_RAIN_PERCENT = 60;
const PROJECTION_DAYS = 5;
const WAIT_DAYS = 2;

// null means "no data". It is never treated as zero.
export type WeatherDay = {
  date: string;
  rainMm: number | null;
  et0Mm: number | null;
  rainProbability: number | null;
};

export type IrrigationEntry = { date: string; mm: number };

export type ProjectionDay = {
  etcMm: number;
  rainMm: number;
  rainProbability: number;
};

export type Advice =
  | { action: "irrigate-now"; mm: number }
  | { action: "irrigate-by"; day: number; mm: number }
  | { action: "wait-for-rain" }
  | { action: "no-need" };

export type IrrigationResult =
  | { status: "out-of-season" }
  | { status: "missing-data"; dates: string[] }
  | {
      status: "ok";
      advice: Advice;
      deficit: number;
      raw: number;
      taw: number;
      kc: number;
      projection: { date: string; dry: number; likely: number }[];
    };

// Kc on a day of the season. The planting date is day 1.
// Returns null outside the season.
export function getKc(crop: Crop, day: number) {
  const { kc, stages } = cropValues[crop];
  const devStart = stages.ini;
  const midStart = devStart + stages.dev;
  const lateStart = midStart + stages.mid;
  const end = lateStart + stages.late;

  if (day < 1 || day > end) return null;
  if (day <= devStart) return kc.ini;
  if (day <= midStart) {
    return kc.ini + ((day - devStart) / stages.dev) * (kc.mid - kc.ini);
  }
  if (day <= lateStart) return kc.mid;
  return kc.mid + ((day - lateStart) / stages.late) * (kc.end - kc.mid);
}

// The first day of the late stage, when the crop ripens.
export function getLateStageStart(crop: Crop, plantingDate: string) {
  const { ini, dev, mid } = cropValues[crop].stages;
  return addDays(plantingDate, ini + dev + mid);
}

// The last day of the season.
export function getSeasonEnd(crop: Crop, plantingDate: string) {
  const { ini, dev, mid, late } = cropValues[crop].stages;
  return addDays(plantingDate, ini + dev + mid + late - 1);
}

// TAW is all the water the soil can hold for the crop. RAW is the part the
// crop can use without stress, which is the limit for irrigating.
export function getSoilLimits(crop: Crop, soil: Soil) {
  const taw = soilWater[soil] * cropValues[crop].rootDepth;
  return { taw, raw: cropValues[crop].p * taw };
}

// The deficit at the end of a day. It stays between 0 and TAW.
export function nextDeficit(
  previous: number,
  day: { etcMm: number; rainMm: number; irrigationMm?: number },
  taw: number,
) {
  const deficit =
    previous +
    day.etcMm -
    EFFECTIVE_RAIN * day.rainMm -
    (day.irrigationMm ?? 0);
  return Math.min(taw, Math.max(0, deficit));
}

// The deficit on each coming day, without rain and with likely rain only.
export function projectDeficit(
  deficit: number,
  days: ProjectionDay[],
  taw: number,
) {
  let dry = deficit;
  let likely = deficit;
  return days.map(({ etcMm, rainMm, rainProbability }) => {
    const likelyRain = rainProbability >= LIKELY_RAIN_PERCENT ? rainMm : 0;
    dry = nextDeficit(dry, { etcMm, rainMm: 0 }, taw);
    likely = nextDeficit(likely, { etcMm, rainMm: likelyRain }, taw);
    return { dry, likely };
  });
}

export function chooseAdvice(
  deficit: number,
  raw: number,
  projection: { dry: number; likely: number }[],
): Advice {
  if (deficit > raw) {
    const rainIsEnough = projection
      .slice(0, WAIT_DAYS)
      .some((day) => day.likely <= raw);
    return rainIsEnough
      ? { action: "wait-for-rain" }
      : { action: "irrigate-now", mm: deficit };
  }

  if (projection.every((day) => day.dry <= raw)) return { action: "no-need" };

  const index = projection.findIndex((day) => day.likely > raw);
  return index === -1
    ? { action: "wait-for-rain" }
    : { action: "irrigate-by", day: index + 1, mm: projection[index].likely };
}

export function calculateIrrigation(input: {
  crop: Crop;
  soil: Soil;
  plantingDate: string;
  today: string;
  weather: WeatherDay[];
  irrigations: IrrigationEntry[];
}): IrrigationResult {
  const { crop, soil, plantingDate, today, weather, irrigations } = input;
  const seasonEnd = getSeasonEnd(crop, plantingDate);
  if (today < plantingDate || today > seasonEnd) {
    return { status: "out-of-season" };
  }

  const { taw, raw } = getSoilLimits(crop, soil);
  const weatherByDate = new Map(weather.map((day) => [day.date, day]));
  const missing: string[] = [];
  const projectionDates: string[] = [];
  const projectionDays: ProjectionDay[] = [];
  let deficit = 0;
  let kcToday = 0;

  // From the planting date to today, then the days of the projection.
  const lastProjected = addDays(today, PROJECTION_DAYS);
  const lastDate = lastProjected < seasonEnd ? lastProjected : seasonEnd;
  for (const [index, date] of dateRange(plantingDate, lastDate).entries()) {
    const kc = getKc(crop, index + 1)!; // the loop never leaves the season
    const { rainMm, et0Mm, rainProbability } = weatherByDate.get(date) ?? {};

    if (rainMm == null || et0Mm == null) {
      missing.push(date);
    } else if (date <= today) {
      const irrigationMm = irrigations
        .filter((entry) => entry.date === date)
        .reduce((sum, entry) => sum + entry.mm, 0);
      deficit = nextDeficit(
        deficit,
        { etcMm: kc * et0Mm, rainMm, irrigationMm },
        taw,
      );
      kcToday = kc;
    } else if (rainProbability == null) {
      missing.push(date);
    } else {
      projectionDates.push(date);
      projectionDays.push({ etcMm: kc * et0Mm, rainMm, rainProbability });
    }
  }

  // One unknown day would make every later deficit wrong, so give no advice.
  if (missing.length > 0) return { status: "missing-data", dates: missing };

  const projection = projectDeficit(deficit, projectionDays, taw);
  return {
    status: "ok",
    advice: chooseAdvice(deficit, raw, projection),
    deficit,
    raw,
    taw,
    kc: kcToday,
    projection: projection.map((day, index) => ({
      date: projectionDates[index],
      ...day,
    })),
  };
}
