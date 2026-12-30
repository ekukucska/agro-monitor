import { area } from "@turf/area";
import { kinks } from "@turf/kinks";
import type { Polygon } from "geojson";
import { crops, soils, type Crop, type Soil } from "@/lib/crops";
import { parseCoordinates } from "@/lib/geometry";

const MIN_HA = 0.5;
const MAX_HA = 200;
const MAX_NAME_LENGTH = 100;

export type FieldInput = {
  name: string;
  crop: Crop;
  soil: Soil;
  plantingDate: Date;
  geometry: Polygon;
  areaHa: number;
};

export type FieldErrors = Partial<
  Record<"name" | "crop" | "soil" | "plantingDate" | "coordinates", string>
>;

// Checks everything the browser sent. The area is always calculated here:
// any area or user id in the form data is ignored.
export function validateFieldInput(
  formData: FormData,
): { data: FieldInput; errors?: undefined } | { errors: FieldErrors } {
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" ? value.trim() : "";
  };

  const errors: FieldErrors = {};
  const name = text("name");
  const crop = text("crop");
  const soil = text("soil");
  const plantingDate = parseDate(text("plantingDate"));
  const { polygon, error } = parseCoordinates(text("coordinates"));

  if (!name) {
    errors.name = "Enter a name.";
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `The name can have at most ${MAX_NAME_LENGTH} characters.`;
  }
  if (!Object.hasOwn(crops, crop)) errors.crop = "Choose a crop.";
  if (!Object.hasOwn(soils, soil)) errors.soil = "Choose a soil type.";

  if (!plantingDate) {
    errors.plantingDate = "Enter a valid date.";
  } else if (plantingDate > oneYearFromNow()) {
    errors.plantingDate =
      "The planting date can be at most one year in the future.";
  }

  const areaHa = polygon ? area(polygon) / 10_000 : 0; // m² to ha
  if (!polygon) {
    errors.coordinates = error;
  } else if (crossesItself(polygon)) {
    errors.coordinates = "The outline of the field must not cross itself.";
  } else if (areaHa < MIN_HA || areaHa > MAX_HA) {
    errors.coordinates = `The field has ${areaHa.toFixed(2)} ha. It must have between ${MIN_HA} and ${MAX_HA} ha.`;
  }

  if (!polygon || !plantingDate || Object.keys(errors).length > 0) {
    return { errors };
  }
  return {
    data: {
      name,
      crop: crop as Crop,
      soil: soil as Soil,
      plantingDate,
      geometry: polygon,
      areaHa: Number(areaHa.toFixed(2)),
    },
  };
}

// Accepts only real dates written as YYYY-MM-DD, so 2026-02-30 is refused.
function parseDate(text: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const date = new Date(`${text}T00:00:00Z`);
  const isReal =
    !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
  return isReal ? date : null;
}

function oneYearFromNow() {
  const date = new Date();
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  return date;
}

function crossesItself(polygon: Polygon) {
  // An outline that passes twice through the same corner also touches itself.
  const corners = polygon.coordinates[0].slice(1).map(String);
  return (
    new Set(corners).size < corners.length ||
    kinks(polygon).features.length > 0
  );
}
