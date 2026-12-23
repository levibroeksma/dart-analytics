import { describe, expect, it } from "vitest";
import { dartWalkSpec, walkDarts } from "@modules/game/dart-walk.module";
import type { DartObservation, EngineFacts } from "@modules/types";

type WalkState = {
  activeParticipantRef: string;
  status: "IN_PROGRESS" | "COMPLETE";
  visitDarts: number;
  hits: number;
  seats: { participantRef: string }[];
};

const dart = (hitTargetNumber: number | null): DartObservation => ({
  hitTargetNumber,
  hitZoneKey: hitTargetNumber === null ? "MISS" : "INNER_SINGLE",
  locationX: null,
  locationY: null,
});

/** A toy game: two darts a visit, done on the third hit. */
function applyDart(state: WalkState, observation: DartObservation): void {
  if (observation.hitTargetNumber !== null) state.hits += 1;
  if (state.hits === 3) state.status = "COMPLETE";
  state.visitDarts = (state.visitDarts + 1) % 2;
}
const fresh = (): WalkState => ({
  activeParticipantRef: "",
  status: "IN_PROGRESS",
  visitDarts: 0,
  hits: 0,
  seats: [{ participantRef: "p1" }, { participantRef: "p2" }],
});
const facts = (numbers: (number | null)[]): EngineFacts =>
  ({
    stages: [],
    turns: [{ darts: numbers.map(dart) }],
  }) as unknown as EngineFacts;
const thrower = (state: WalkState) => state.hits % 2;

describe("walkDarts", () => {
  it("plays every dart while the game is in play, then makes the thrower active", () => {
    const state = walkDarts(fresh(), facts([5, null]), applyDart, thrower);
    expect(state).toMatchObject({ hits: 1, activeParticipantRef: "p2" });
  });

  it("ignores darts after the game ends", () => {
    const state = walkDarts(fresh(), facts([1, 2, 3, 4]), applyDart, thrower);
    expect(state).toMatchObject({ hits: 3, status: "COMPLETE" });
  });
});

describe("dartWalkSpec", () => {
  const spec = dartWalkSpec<unknown, WalkState>({
    rulesetVersionKey: "BOWLS_DARTS_V1",
    fold: (log) => walkDarts(fresh(), log, applyDart, thrower),
    applyDart,
  });

  it("is one SHARED stage, open while the visit holds darts", () => {
    expect(spec.stageOwnership).toBe("SHARED");
    const turn = { completedAt: null } as never;
    expect(
      spec.isVisitOpen(turn, { ...fresh(), visitDarts: 1 }, undefined),
    ).toBe(true);
    expect(spec.isVisitOpen(turn, fresh(), undefined)).toBe(false);
  });

  it("knows the completing dart and refuses darts once the game is over", () => {
    const two = { ...fresh(), hits: 2 };
    expect(spec.wouldComplete(two, dart(7), undefined, null as never)).toBe(
      true,
    );
    expect(spec.wouldComplete(fresh(), dart(7), undefined, null as never)).toBe(
      false,
    );
    expect(
      spec.refusal({ ...fresh(), status: "COMPLETE" }, dart(1)),
    ).not.toBeNull();
    expect(spec.refusal(fresh(), dart(1))).toBeNull();
  });

  it("aims at nothing unless the game names an intent", () => {
    expect(spec.intent?.(fresh(), undefined)).toEqual({
      intendedTargetNumber: null,
      intendedZoneKey: null,
    });
    const bull = { intendedTargetNumber: 25, intendedZoneKey: "INNER_BULL" };
    const aimed = dartWalkSpec<unknown, WalkState>({
      rulesetVersionKey: "LAWN_DARTS_V1",
      fold: (log) => walkDarts(fresh(), log, applyDart, thrower),
      applyDart,
      intent: bull as never,
    });
    expect(aimed.intent?.(fresh(), undefined)).toEqual(bull);
  });

  it("reads the intent off the state when given a function", () => {
    const aimed = dartWalkSpec<unknown, WalkState>({
      rulesetVersionKey: "SNOOKER_DARTS_V1",
      fold: (log) => walkDarts(fresh(), log, applyDart, thrower),
      applyDart,
      intent: (state) => ({
        intendedTargetNumber: state.hits + 16,
        intendedZoneKey: null,
      }),
    });
    expect(aimed.intent?.({ ...fresh(), hits: 2 }, undefined)).toEqual({
      intendedTargetNumber: 18,
      intendedZoneKey: null,
    });
  });
});
