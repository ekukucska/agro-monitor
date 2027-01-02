// The explanations of all technical terms, used by the info buttons.
export const terms = {
  et0: {
    name: "Evaporation (ET₀)",
    meaning:
      "The water that a field of short grass would lose in one day to the air, from the soil and through the plants.",
  },
  raw: {
    name: "Irrigation limit (RAW)",
    meaning:
      "How much water can be missing from the soil before the crop starts to suffer.",
  },
  taw: {
    name: "Water the soil can hold (TAW)",
    meaning:
      "The most water the soil can store for the crop, as deep as its roots reach.",
  },
  kc: {
    name: "Crop water factor (Kc)",
    meaning:
      "How much water the crop uses at its current growth stage, compared with short grass.",
  },
  ndvi: {
    name: "Plant health index (NDVI)",
    meaning:
      "A satellite measurement of how green and dense the plants are, usually between 0 and 1 for a field, where higher means more healthy green leaves.",
  },
  mm: {
    name: "mm (millimetre)",
    meaning:
      "An amount of rain or irrigation: 1 mm is 1 litre of water on every square metre.",
  },
  ha: {
    name: "ha (hectare)",
    meaning:
      "An area of 10,000 square metres, like a square of 100 by 100 metres.",
  },
} as const;

export type Term = keyof typeof terms;
