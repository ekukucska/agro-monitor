// The 3 demo fields. The crops, soils, irrigations and NDVI values are
// invented. The rain and ET0 in demo-weather.json are real and unchanged.
import type { Polygon } from "geojson";
import demoWeather from "@/data/demo-weather.json";
import type { Crop, Soil } from "@/lib/crops";
import type { IrrigationEntry, WeatherDay } from "@/lib/irrigation";
import type { Reading } from "@/lib/ndvi";

export type DemoField = {
  id: string; // fixed, so the seed always restores the same 3 fields
  name: string;
  crop: Crop;
  soil: Soil;
  plantingDate: string;
  today: string;
  geometry: Polygon;
  irrigations: IrrigationEntry[];
  readings: Reading[];
  weather: WeatherDay[];
};

export const demoWeatherDownloadedAt = demoWeather.downloadedAt;

// The archive holds no rain probability, so the days from "today" on get an
// invented one, as the spec describes.
function getDemoWeather(
  key: keyof typeof demoWeather.fields,
  today: string,
): WeatherDay[] {
  return demoWeather.fields[key].days.map((day) => ({
    ...day,
    rainProbability: day.date < today ? null : day.rainMm >= 1 ? 80 : 10,
  }));
}

const irrigate: DemoField = {
  id: "de0000000000000000000001",
  name: "Demo: Maize near Șag",
  crop: "maize",
  soil: "loam",
  plantingDate: "2026-04-20",
  today: "2026-07-15",
  geometry: {
    type: "Polygon",
    coordinates: [
      [
        [21.11787, 45.65791],
        [21.12388, 45.65971],
        [21.12851, 45.65455],
        [21.12345, 45.65233],
        [21.11787, 45.65791],
      ],
    ],
  },
  irrigations: [
    { date: "2026-06-20", mm: 40 },
    { date: "2026-06-29", mm: 40 },
    { date: "2026-07-07", mm: 40 },
  ],
  readings: [
    { date: "2026-04-28", ndviMean: 0.16, clearPercent: 97 },
    { date: "2026-05-11", ndviMean: 0.22, clearPercent: 91 },
    { date: "2026-05-23", ndviMean: 0.35, clearPercent: 88 },
    { date: "2026-06-05", ndviMean: 0.52, clearPercent: 79 },
    { date: "2026-06-12", ndviMean: 0.31, clearPercent: 24 }, // cloudy, ignored
    { date: "2026-06-17", ndviMean: 0.68, clearPercent: 95 },
    { date: "2026-06-27", ndviMean: 0.78, clearPercent: 100 },
    { date: "2026-07-05", ndviMean: 0.82, clearPercent: 98 },
    { date: "2026-07-12", ndviMean: 0.79, clearPercent: 96 },
  ],
  weather: getDemoWeather("irrigate", "2026-07-15"),
};

const wait: DemoField = {
  id: "de0000000000000000000002",
  name: "Demo: Sunflower west of Timișoara",
  crop: "sunflower",
  soil: "clay",
  plantingDate: "2026-04-10",
  today: "2026-06-30",
  geometry: {
    type: "Polygon",
    coordinates: [
      [
        [21.02663, 45.81199],
        [21.03745, 45.81223],
        [21.03753, 45.80691],
        [21.02809, 45.80667],
        [21.02663, 45.81199],
      ],
    ],
  },
  irrigations: [
    { date: "2026-06-08", mm: 45 },
    { date: "2026-06-18", mm: 45 },
    { date: "2026-06-25", mm: 40 },
  ],
  readings: [
    { date: "2026-04-18", ndviMean: 0.15, clearPercent: 93 },
    { date: "2026-04-30", ndviMean: 0.21, clearPercent: 86 },
    { date: "2026-05-13", ndviMean: 0.38, clearPercent: 90 },
    { date: "2026-05-25", ndviMean: 0.58, clearPercent: 99 },
    { date: "2026-06-07", ndviMean: 0.73, clearPercent: 84 },
    { date: "2026-06-19", ndviMean: 0.8, clearPercent: 96 },
    { date: "2026-06-27", ndviMean: 0.79, clearPercent: 100 },
  ],
  weather: getDemoWeather("wait", "2026-06-30"),
};

// This one also shows the NDVI warning: 0.61 falls to 0.47.
const noNeed: DemoField = {
  id: "de0000000000000000000003",
  name: "Demo: Maize east of Dumbrăvița",
  crop: "maize",
  soil: "clay",
  plantingDate: "2026-04-20",
  today: "2026-06-16",
  geometry: {
    type: "Polygon",
    coordinates: [
      [
        [21.3303, 45.83867],
        [21.33974, 45.83795],
        [21.33837, 45.83334],
        [21.3309, 45.83406],
        [21.3303, 45.83867],
      ],
    ],
  },
  irrigations: [],
  readings: [
    { date: "2026-04-27", ndviMean: 0.17, clearPercent: 95 },
    { date: "2026-05-08", ndviMean: 0.21, clearPercent: 82 },
    { date: "2026-05-18", ndviMean: 0.31, clearPercent: 94 },
    { date: "2026-05-28", ndviMean: 0.46, clearPercent: 98 },
    { date: "2026-06-07", ndviMean: 0.61, clearPercent: 89 },
    { date: "2026-06-15", ndviMean: 0.47, clearPercent: 92 },
  ],
  weather: getDemoWeather("noNeed", "2026-06-16"),
};

export const demoFields = { irrigate, wait, noNeed };
