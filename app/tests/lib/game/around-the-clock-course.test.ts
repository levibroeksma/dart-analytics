import { describe, expect, it } from "vitest";
import {
  defaultRallyCourse,
  RALLY_COURSE_BOUNDS,
  rallyCourseOf,
} from "@lib/game/around-the-clock-course";

describe("around-the-clock course", () => {
  it("starts at full length with an obstacle every fifth segment", () => {
    const course = defaultRallyCourse();
    expect(course).toHaveLength(RALLY_COURSE_BOUNDS.max);
    expect(
      course.flatMap(({ obstacle }, index) => (obstacle ? [index] : [])),
    ).toEqual([4, 9, 14, 19]);
  });

  it("returns a new course each time", () => {
    const first = defaultRallyCourse();
    first[0].number = 1;
    expect(defaultRallyCourse()[0].number).toBe(20);
  });

  it.each([
    [0, 5],
    [7, 7],
    [99, 20],
  ])("clamps a length of %i to %i segments", (length, expected) => {
    expect(rallyCourseOf(defaultRallyCourse(), length)).toHaveLength(expected);
  });

  it("stores an obstacle as two hits", () => {
    expect(
      rallyCourseOf(defaultRallyCourse(), 5).map(({ hits }) => hits),
    ).toEqual([1, 1, 1, 1, 2]);
  });
});
