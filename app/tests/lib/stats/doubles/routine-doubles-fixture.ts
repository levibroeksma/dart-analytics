import type { DoublesProgress } from "@modules/types";

/** A player's doubles with a full comparison: 747 darts, 77 hits, a verdict of Same. */
export const ROUTINE_DOUBLES: DoublesProgress = {
  darts: 747,
  latest: { darts: 300, hits: 27, medianMm: 26.4, driftX: 0, driftY: 4.1 },
  previous: { darts: 300, hits: 32, medianMm: 27.7, driftX: 0, driftY: 4 },
  verdict: "SAME",
  doubles: [
    { number: 1, darts: 15, hits: 3 },
    { number: 3, darts: 70, hits: 4 },
    { number: 4, darts: 80, hits: 9 },
    { number: 5, darts: 82, hits: 5 },
    { number: 6, darts: 71, hits: 10 },
    { number: 8, darts: 80, hits: 15 },
    { number: 10, darts: 82, hits: 9 },
    { number: 12, darts: 72, hits: 9 },
    { number: 16, darts: 80, hits: 5 },
    { number: 19, darts: 6, hits: 0 },
    { number: 20, darts: 109, hits: 8 },
  ],
  misses: { inside: 283, outside: 332, other: 55 },
  byDart: [
    { dartNumber: 1, darts: 250, hits: 20 },
    { dartNumber: 2, darts: 249, hits: 36 },
    { dartNumber: 3, darts: 248, hits: 21 },
  ],
  preferred: {
    attempts: 226,
    doubles: [
      { finish: 32, attempts: 70 },
      { finish: 40, attempts: 64 },
      { finish: 50, attempts: 18 },
      { finish: 36, attempts: 16 },
    ],
  },
};

/** The same player before any routine dart. */
export const NO_ROUTINE_DOUBLES: DoublesProgress = {
  darts: 0,
  latest: { darts: 0, hits: 0, medianMm: null, driftX: null, driftY: null },
  previous: null,
  verdict: null,
  doubles: [],
  misses: { inside: 0, outside: 0, other: 0 },
  byDart: [1, 2, 3].map((dartNumber) => ({ dartNumber, darts: 0, hits: 0 })),
  preferred: { attempts: 0, doubles: [] },
};
