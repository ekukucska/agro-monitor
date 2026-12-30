// Downloads daily weather from Open-Meteo. No API key is needed.
import type { Polygon } from "geojson";
import { addDays, dateRange, TIME_ZONE } from "@/lib/dates";
import type { WeatherDay } from "@/lib/irrigation";

const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

// The forecast API covers the last 7 days too. Older days come from the
// historical API, so the two never overlap.
export const PAST_DAYS = 7;
export const FORECAST_DAYS = 7;

// precipitation_sum is used because rain_sum leaves out showers.
const VARIABLES = ["precipitation_sum", "et0_fao_evapotranspiration"];
const PROBABILITY = "precipitation_probability_max";

export type DailyResponse = {
  daily: { time: string[] } & Record<string, unknown[] | undefined>;
};

export async function fetchWeather(geometry: Polygon, dates: string[], today: string) {
  const forecastStart = addDays(today, -PAST_DAYS);
  const older = dates.filter((date) => date < forecastStart);
  const recent = dates.filter((date) => date >= forecastStart);

  // If one call fails, the whole refresh fails and nothing is overwritten.
  const responses = await Promise.all([
    ...(older.length > 0
      ? [fetchDaily(ARCHIVE_URL, geometry, older, VARIABLES)]
      : []),
    fetchDaily(FORECAST_URL, geometry, recent, [...VARIABLES, PROBABILITY]),
  ]);
  return joinDays(dates, responses);
}

// Returns exactly one entry per expected date. Values that are not in any
// response become null, which means "no data".
export function joinDays(
  dates: string[],
  responses: DailyResponse[],
): WeatherDay[] {
  const days = new Map<string, WeatherDay>();
  for (const { daily } of responses) {
    const value = (variable: string, index: number) => {
      const number = daily[variable]?.[index];
      return typeof number === "number" ? number : null;
    };
    daily.time.forEach((date, index) => {
      days.set(date, {
        date,
        rainMm: value("precipitation_sum", index),
        et0Mm: value("et0_fao_evapotranspiration", index),
        rainProbability: value(PROBABILITY, index),
      });
    });
  }
  return dates.map(
    (date) =>
      days.get(date) ?? { date, rainMm: null, et0Mm: null, rainProbability: null },
  );
}

async function fetchDaily(
  url: string,
  geometry: Polygon,
  dates: string[],
  variables: string[],
): Promise<DailyResponse> {
  const { latitude, longitude } = getCentre(geometry);
  const query = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    start_date: dates[0],
    end_date: dates[dates.length - 1],
    daily: variables.join(","),
    timezone: TIME_ZONE,
  });
  const response = await fetch(`${url}?${query}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Open-Meteo answered with status ${response.status}`);
  }
  const body = await response.json();
  if (!Array.isArray(body?.daily?.time)) {
    throw new Error("Open-Meteo sent an answer without daily data");
  }
  return body;
}

// The middle of the field's bounding box. Weather models use cells of several
// km, so this is precise enough.
function getCentre(geometry: Polygon) {
  const corners = geometry.coordinates[0];
  const middle = (values: number[]) =>
    (Math.min(...values) + Math.max(...values)) / 2;
  return {
    latitude: middle(corners.map((corner) => corner[1])),
    longitude: middle(corners.map((corner) => corner[0])),
  };
}

// Out of season only the recent days and the forecast are needed.
export function getNeededDates(
  plantingDate: string,
  seasonEnd: string,
  today: string,
) {
  const recentStart = addDays(today, -PAST_DAYS);
  const inSeason = plantingDate <= today && today <= seasonEnd;
  const start =
    inSeason && plantingDate < recentStart ? plantingDate : recentStart;
  return dateRange(start, addDays(today, FORECAST_DAYS));
}
