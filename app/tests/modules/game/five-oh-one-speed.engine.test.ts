import { beforeEach, describe, expect, it } from "vitest";
import {
  FiveOhOneEngine,
  legResultsOf,
} from "@modules/game/five-oh-one.engine.module";
import { isSpeedFiveOhOne } from "@modules/game/match-format.module";
import type { DartObservation, DartZoneKey } from "@modules/types";
import type { FiveOhOneV3Snapshot, Seated } from "@lib/types";

const config = {
  startingScore: 40,
  checkIn: "STRAIGHT_IN",
  checkOut: "DOUBLE_OUT",
  maxDartsPerTurn: 3,
  maxVisitScore: 180,
  durationType: "MINUTES",
  durationValue: 10,
  legs: null,
  sets: null,
  winByTwo: null,
  seats: [
    {
      participantRef: "p1",
      displayName: "P1",
      sideKey: "A",
      participantTypeKey: "PLAYER" as const,
    },
  ],
} satisfies Seated<FiveOhOneV3Snapshot>;

const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
  locationY: number,
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: 0,
  locationY,
});
const MISS = dart(null, "MISS", -200);
const D20 = dart(20, "DOUBLE", -166);
const FINISH = { scoreAttempted: 40, finishedOnDouble: true };

describe("Speed 501", () => {
  let engine: FiveOhOneEngine;
  const legsWon = () => engine.state().sides[0]!.legsWon;
  const completedLegs = () => legResultsOf(engine.facts(), config).length;

  beforeEach(() => {
    engine = new FiveOhOneEngine(config, undefined, "501_V3");
  });

  it("is recognised from its config", () => {
    expect(isSpeedFiveOhOne(config)).toBe(true);
    expect(
      isSpeedFiveOhOne({
        ...config,
        durationType: "MATCH",
        durationValue: null,
        legs: { mode: "FIRST_TO", count: 1 },
      }),
    ).toBe(false);
  });

  it("never ends on a leg count", () => {
    for (let leg = 0; leg < 25; leg += 1) {
      expect(engine.wouldComplete(FINISH)).toBe(false);
      engine.record(FINISH);
    }
    expect(legsWon()).toBe(25);
    expect(engine.isComplete()).toBe(false);
  });

  it("ends after one more visit when no visit is open", () => {
    engine.record(FINISH);
    engine.expireTimer();
    expect(engine.isComplete()).toBe(false);
    engine.record({ scoreAttempted: 10 });
    expect(engine.isComplete()).toBe(true);
    expect(() => engine.record({ scoreAttempted: 10 })).toThrow();
    expect(() => engine.record(MISS)).toThrow();
    expect(engine.facts().turns).toHaveLength(2);
    expect(completedLegs()).toBe(1);
  });

  it("counts the checkout of the visit that was open at expiry", () => {
    engine.record(MISS);
    engine.expireTimer();
    expect(engine.isComplete()).toBe(false);
    expect(engine.wouldComplete(D20)).toBe(true);
    engine.record(D20);
    expect(engine.isComplete()).toBe(true);
    expect(completedLegs()).toBe(1);
    expect(engine.facts().stages).toHaveLength(1);
  });

  it("reopens on undo and ends again on the next closed visit", () => {
    engine.record({ scoreAttempted: 2 });
    engine.record({ scoreAttempted: 2 });
    engine.expireTimer();
    engine.record({ scoreAttempted: 2 });
    engine.undo();
    engine.undo();
    expect(engine.isComplete()).toBe(false);
    engine.record({ scoreAttempted: 4 });
    expect(engine.isComplete()).toBe(true);
  });

  it("starts unexpired when rebuilt from facts", () => {
    engine.expireTimer();
    engine.record({ scoreAttempted: 2 });
    const resumed = new FiveOhOneEngine(config, engine.facts(), "501_V3");
    expect(resumed.isComplete()).toBe(false);
  });

  it("stays over when rebuilt with the visit count stored at expiry", () => {
    engine.record({ scoreAttempted: 2 });
    engine.expireTimer();
    expect(engine.closedVisitsAtExpiry).toBe(1);
    engine.record({ scoreAttempted: 2 });
    const resumed = new FiveOhOneEngine(config, engine.facts(), "501_V3");
    resumed.expireTimer(1);
    expect(resumed.isComplete()).toBe(true);
  });
});
