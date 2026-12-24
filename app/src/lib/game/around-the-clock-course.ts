import type { RallyFormSegment } from "./types";

/** The segments a Car Rally course may hold, shared by the schema and the setup form. */
export const RALLY_COURSE_BOUNDS = { min: 5, max: 20 } as const;

/** Segments a fresh Car Rally form starts with. */
export const RALLY_DEFAULT_LENGTH = 10;

const DEFAULT_NUMBERS = [
  20, 5, 12, 9, 14, 11, 8, 16, 7, 25, 19, 3, 17, 2, 15, 10, 6, 13, 4, 18,
];
const OBSTACLE_EVERY = 5;

/** A fresh course at full length: every fifth segment is an obstacle, the form shows as many as the player picked. */
export function defaultRallyCourse(): RallyFormSegment[] {
  return DEFAULT_NUMBERS.map((number, index) => ({
    number,
    obstacle: (index + 1) % OBSTACLE_EVERY === 0,
  }));
}

/** The first `length` segments (clamped to the course bounds) as the config stores them. */
export function rallyCourseOf(
  segments: readonly RallyFormSegment[],
  length: number,
): { number: number; hits: 1 | 2 }[] {
  const { min, max } = RALLY_COURSE_BOUNDS;
  return segments
    .slice(0, Math.min(max, Math.max(min, length)))
    .map(({ number, obstacle }) => ({ number, hits: obstacle ? 2 : 1 }));
}
