import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { scramPlay } from "@lib/game/scram-play.data";
import { ScramEngine } from "@modules/game/scram.engine.module";
import type {
  ScramPlayContext,
  ScramResultsSnapshot,
  ScramSnapshot,
  Seated,
} from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const SEATS = ["Levi", "Sam"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "AB"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));
const SNAPSHOT = { seats: SEATS } as unknown as Seated<ScramSnapshot>;

const dart = (
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation => ({
  hitTargetNumber,
  hitZoneKey,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");

function contextAfter(
  darts: DartObservation[],
  resultsSnapshot: ScramResultsSnapshot | null = null,
) {
  const engine = new ScramEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...scramPlay(),
    resultsSnapshot,
    hiddenTurnKey: null,
    $store: {
      game: {
        configSnapshot: SNAPSHOT,
        stages: facts.stages,
        turns: facts.turns,
        seats: SEATS,
      },
    },
  } as unknown as ScramPlayContext;
}

describe("scramPlay readouts", () => {
  it("shows the phase, roles, open targets and each seat's role", () => {
    const ctx = contextAfter([
      dart(20, "SINGLE"),
      dart(25, "INNER_BULL"),
      miss,
    ]);
    expect(ctx.subtitle()).toBe("Phase 1 of 2");
    expect(ctx.openCountLabel()).toBe("19");
    expect(ctx.rolesCaption()).toBe("Levi stops · Sam scores");
    expect(ctx.isOpen(20)).toBe(false);
    expect(ctx.isOpen(25)).toBe(false);
    expect(ctx.isOpen(19)).toBe(true);
    expect(ctx.roleLabelFor("p1")).toBe("Stopper");
    expect(ctx.roleLabel()).toBe("Scorer");
  });

  it("reads the Scorer's open visit points and total", () => {
    const ctx = contextAfter([
      dart(20, "SINGLE"),
      miss,
      miss,
      dart(19, "TREBLE"),
      dart(20, "TREBLE"),
    ]);
    expect(ctx.visitLabel()).toBe("57");
    expect(ctx.visitLabelFor("p1")).toBe("–");
    expect(ctx.totalLabelFor("p2")).toBe("57");
  });

  it("previews what counted in the last visit", () => {
    const ctx = contextAfter([
      dart(20, "SINGLE"),
      miss,
      miss,
      dart(19, "TREBLE"),
      dart(20, "TREBLE"),
    ]);
    expect(ctx.previewSegments().map((s) => s.status)).toEqual([
      "hit",
      "miss",
      "empty",
    ]);
  });

  it("is blank before the config loads", () => {
    const ctx = contextAfter([]);
    ctx.$store.game.configSnapshot = null;
    expect(ctx.subtitle()).toBe("");
    expect(ctx.openCountLabel()).toBe("");
    expect(ctx.rolesCaption()).toBe("");
    expect(ctx.isOpen(1)).toBe(true);
  });

  it("lists standings with the higher Scorer total on top", () => {
    const ctx = contextAfter([], {
      status: "COMPLETE",
      winningSideKey: "B",
      seats: [
        {
          participantRef: "p1",
          sideKey: "A",
          total: 90,
          best: 40,
          stopDarts: 30,
        },
        {
          participantRef: "p2",
          sideKey: "B",
          total: 140,
          best: 60,
          stopDarts: 27,
        },
      ],
    } as unknown as ScramResultsSnapshot);
    expect(ctx.standings().map((s) => [s.place, s.name, s.winner])).toEqual([
      ["1st", "Sam", true],
      ["2nd", "Levi", false],
    ]);
  });

  it("has no standings before results and titles equal totals a tie", () => {
    expect(contextAfter([]).standings()).toEqual([]);
    const ctx = contextAfter([], {
      status: "TIE",
      winningSideKey: null,
      seats: [],
    } as unknown as ScramResultsSnapshot);
    expect(ctx.resultsTitle()).toBe("It's a tie");
  });
});
