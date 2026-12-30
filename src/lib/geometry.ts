// Converts between the coordinates text shown in the form and GeoJSON.
// Used by both the browser and the server, so drawing and typing always
// produce the same polygon.
import type { Polygon } from "geojson";

const MAX_CORNERS = 500;
const LINE = /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/;

// 6 decimals are about 10 cm on the ground.
const round = (value: number) => Number(value.toFixed(6));

type ParseResult =
  | { polygon: Polygon; error?: undefined }
  | { polygon: null; error: string };

const fail = (error: string): ParseResult => ({ polygon: null, error });

// Text has one "latitude, longitude" pair per line. GeoJSON uses [lng, lat].
export function parseCoordinates(text: string): ParseResult {
  const ring: number[][] = [];

  for (const [index, rawLine] of text.split("\n").entries()) {
    const line = rawLine.trim();
    if (!line) continue;

    const match = LINE.exec(line);
    if (!match) {
      return fail(
        `Line ${index + 1}: write latitude, longitude, for example 45.7489, 21.2087.`,
      );
    }
    const lat = round(Number(match[1]));
    const lng = round(Number(match[2]));
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return fail(
        `Line ${index + 1}: latitude must be between -90 and 90, longitude between -180 and 180.`,
      );
    }

    // Skip a corner that repeats the one before it.
    const last = ring.at(-1);
    if (last?.[0] !== lng || last?.[1] !== lat) {
      ring.push([lng, lat]);
    }
  }

  // The first corner may also be typed at the end; the ring is closed below.
  const [first, last] = [ring[0], ring.at(-1)];
  if (ring.length > 1 && first[0] === last?.[0] && first[1] === last?.[1]) {
    ring.pop();
  }

  if (ring.length < 3) {
    return fail("A field needs at least 3 different corners.");
  }
  if (ring.length > MAX_CORNERS) {
    return fail(`A field can have at most ${MAX_CORNERS} corners.`);
  }
  return { polygon: { type: "Polygon", coordinates: [[...ring, ring[0]]] } };
}

export function formatCoordinates(polygon: Polygon) {
  return polygon.coordinates[0]
    .slice(0, -1) // the last point only closes the ring
    .map(([lng, lat]) => `${round(lat)}, ${round(lng)}`)
    .join("\n");
}
