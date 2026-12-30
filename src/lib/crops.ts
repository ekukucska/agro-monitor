// Crop and soil values live here, not in the database.
export const crops = {
  maize: "Maize",
  wheat: "Winter wheat",
  sunflower: "Sunflower",
} as const;

export const soils = {
  sandy: "Sandy",
  loam: "Loam",
  clay: "Clay",
} as const;

export type Crop = keyof typeof crops;
export type Soil = keyof typeof soils;

type CropValues = {
  kc: { ini: number; mid: number; end: number };
  stages: { ini: number; dev: number; mid: number; late: number }; // days
  rootDepth: number; // m
  p: number; // share of the soil water the crop can use without stress
};

// Checked against FAO-56 tables 11 (stages), 12 (Kc) and 22 (roots, p).
export const cropValues: Record<Crop, CropValues> = {
  maize: {
    kc: { ini: 0.3, mid: 1.2, end: 0.6 },
    stages: { ini: 30, dev: 40, mid: 50, late: 30 },
    rootDepth: 1.0,
    p: 0.55,
  },
  wheat: {
    kc: { ini: 0.4, mid: 1.15, end: 0.3 },
    // A local estimate: no row in FAO-56 table 11 matches these lengths.
    stages: { ini: 150, dev: 60, mid: 40, late: 20 },
    rootDepth: 1.5,
    p: 0.55,
  },
  sunflower: {
    kc: { ini: 0.35, mid: 1.1, end: 0.35 },
    stages: { ini: 25, dev: 35, mid: 45, late: 25 },
    rootDepth: 1.0,
    p: 0.45,
  },
};

// Water the soil can hold for the crop, in mm per m of depth (FAO-56 table 19).
export const soilWater: Record<Soil, number> = {
  sandy: 80,
  loam: 150,
  clay: 180,
};
