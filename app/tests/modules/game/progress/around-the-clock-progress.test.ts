import { expect, it } from "vitest";
import { clockTitle } from "@lib/game/around-the-clock-labels";
import { aroundTheClockProgress } from "@modules/game/progress/around-the-clock-progress";
import type { AroundTheClockEngineConfig, SeatFact } from "@lib/types";

const SEATS = [
  { participantRef: "p1", sideKey: "A", displayName: "Levi" },
] as SeatFact[];
const FACTS = { stages: [], turns: [] };

const v5 = (over: object) =>
  ({
    variant: "CLOCK",
    pathDirection: "LOW_TO_HIGH",
    oddsFirst: false,
    segmentRule: "ANY",
    difficulty: "EASY",
    onFail: "STEP_BACK",
    lives: null,
    durationType: "UNTIMED",
    durationValue: null,
    bedRule: null,
    course: null,
    seats: SEATS,
    ...over,
  }) as AroundTheClockEngineConfig;

it("shows the target an untouched session opens on, along its own path", () => {
  const target = (config: AroundTheClockEngineConfig) =>
    aroundTheClockProgress.AROUND_THE_CLOCK_V5(config, FACTS).big;
  expect(target(v5({}))).toMatchObject({ value: "1" });
  expect(target(v5({ pathDirection: "HIGH_TO_LOW" }))).not.toEqual(
    target(v5({})),
  );
});

it("names a variant, never the plain clock", () => {
  const bed = v5({ variant: "THREE_IN_A_BED", bedRule: "WEDGE" });
  const detail = (config: AroundTheClockEngineConfig) =>
    aroundTheClockProgress.AROUND_THE_CLOCK_V5(config, FACTS).detail;
  expect(detail(bed)).toContain(clockTitle(bed));
  expect(detail(v5({}))).not.toContain(clockTitle(v5({})));
});
