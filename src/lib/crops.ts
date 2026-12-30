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
