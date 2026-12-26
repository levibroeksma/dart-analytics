import type { SwitchingAimProgress, SwitchingProgress } from "@modules/types";

const NO_WINDOW = { darts: 0, hits: 0, medianMm: null, trebles: 0 };

/** One aim before its first dart. */
export const NO_AIM: SwitchingAimProgress = {
  darts: 0,
  latest: NO_WINDOW,
  previous: null,
  verdict: null,
  byDart: [1, 2, 3].map((dartNumber) => ({
    dartNumber,
    darts: 0,
    hits: 0,
    target: null,
  })),
  beds: [],
  visits: null,
};

/** 959 darts at the 20, 19 and 18, a verdict of Same. */
export const SEGMENT: SwitchingAimProgress = {
  darts: 959,
  latest: { darts: 300, hits: 163, medianMm: 15.5, trebles: 19 },
  previous: { darts: 300, hits: 164, medianMm: 16, trebles: 16 },
  verdict: "SAME",
  byDart: [
    { dartNumber: 1, darts: 324, hits: 178, target: 20 },
    { dartNumber: 2, darts: 319, hits: 160, target: 19 },
    { dartNumber: 3, darts: 316, hits: 165, target: 18 },
  ],
  beds: [
    {
      number: 18,
      darts: 314,
      hits: 164,
      drift: { x: 2.7, y: 0 },
      sides: {
        left: { number: 1, misses: 63 },
        right: { number: 4, misses: 61 },
      },
    },
    {
      number: 19,
      darts: 318,
      hits: 160,
      drift: { x: 0.4, y: 0 },
      sides: {
        left: { number: 7, misses: 70 },
        right: { number: 3, misses: 1 },
      },
    },
    {
      number: 20,
      darts: 327,
      hits: 179,
      drift: { x: -3.3, y: 0 },
      sides: {
        left: { number: 5, misses: 73 },
        right: { number: 1, misses: 46 },
      },
    },
  ],
  visits: [42, 98, 130, 46],
};

/** 236 darts at four doubles, too few to compare. */
export const DOUBLE: SwitchingAimProgress = {
  ...NO_AIM,
  darts: 236,
  latest: { darts: 236, hits: 30, medianMm: 26.1, trebles: 0 },
  beds: [
    { number: 3, darts: 70, hits: 4, drift: { x: -4, y: 0.2 }, sides: null },
    { number: 5, darts: 82, hits: 5, drift: { x: 5, y: 40 }, sides: null },
    {
      number: 8,
      darts: 80,
      hits: 15,
      drift: { x: -2.5, y: -2.9 },
      sides: null,
    },
    { number: 9, darts: 4, hits: 0, drift: null, sides: null },
  ],
  visits: [60, 15, 2, 1],
};

/** A player with segment and double darts and nothing from Random Targets. */
export const SWITCHING: SwitchingProgress = {
  segment: SEGMENT,
  double: DOUBLE,
  treble: NO_AIM,
  randomTargets: {
    single: { darts: 0, hits: 0 },
    bull: { darts: 0, hits: 0 },
    visits: 0,
    fullVisits: 0,
  },
};
