import { describe, expect, it } from "vitest";
import { bucketFloor } from "@lib/stats/bucket-floor";

/** Postgres `date_trunc(unit, from AT TIME ZONE tz) AT TIME ZONE tz` semantics; weeks start Monday. */
describe("bucketFloor", () => {
  it.each([
    [
      "2026-12-17T18:31:00.000Z",
      "week",
      "Europe/Amsterdam",
      "2026-12-13T23:00:00.000Z",
    ],
    [
      "2026-10-25T12:00:00.000Z",
      "day",
      "Europe/Amsterdam",
      "2026-10-24T22:00:00.000Z",
    ],
    [
      "2026-03-29T12:00:00.000Z",
      "month",
      "Europe/Amsterdam",
      "2026-02-28T23:00:00.000Z",
    ],
    ["2026-12-17T18:31:00.000Z", "year", "UTC", "2026-01-01T00:00:00.000Z"],
    [
      "2026-01-15T00:00:00.000Z",
      "month",
      "Europe/Amsterdam",
      "2025-12-31T23:00:00.000Z",
    ],
    [
      "2026-11-03T03:30:00.000Z",
      "day",
      "America/New_York",
      "2026-11-02T05:00:00.000Z",
    ],
    [
      "2026-12-13T23:00:00.000Z",
      "week",
      "Europe/Amsterdam",
      "2026-12-13T23:00:00.000Z",
    ],
  ] as const)("%s floors to its %s in %s: %s", (from, unit, tz, expected) => {
    expect(bucketFloor(from, unit, tz)).toBe(expected);
  });
});
