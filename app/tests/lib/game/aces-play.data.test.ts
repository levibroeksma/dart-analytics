import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { acesPlay } from "@lib/game/aces-play.data";
import { AcesEngine } from "@modules/game/aces.engine.module";
import type { Seated, TennisDartsPlayContext, AcesSnapshot } from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const SEATS = ["You", "Sam"].map((displayName, index) => ({
  participantRef: `p${index + 1}`,
  displayName,
  sideKey: "AB"[index]!,
  participantTypeKey: index === 0 ? ("PLAYER" as const) : ("GUEST" as const),
}));
const SNAPSHOT = { sets: 1, seats: SEATS } as unknown as Seated<AcesSnapshot>;
const dart = (n: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: n,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});

function contextAfter(darts: DartObservation[]) {
  const engine = new AcesEngine(SNAPSHOT);
  for (const observation of darts) engine.record(observation);
  const facts = engine.facts();
  return {
    ...acesPlay(),
    resultsSnapshot: null,
    hiddenTurnKey: null,
    $store: {
      game: {
        configSnapshot: SNAPSHOT,
        stages: facts.stages,
        turns: facts.turns,
        seats: SEATS,
      },
    },
  } as unknown as TennisDartsPlayContext;
}

describe("acesPlay", () => {
  it("posts the server's every-dart total as the target to beat", () => {
    const ctx = contextAfter([
      dart(5, "SINGLE"),
      dart(20, "TREBLE"),
      dart(25, "OUTER_BULL"),
    ]);
    expect(ctx.pointCaption()).toBe("To beat 67");
    expect(ctx.visitLabelFor("p1")).toBe("67");
    expect(ctx.previewSegments().map((segment) => segment.status)).toEqual([
      "hit",
      "miss",
      "miss",
    ]);
  });

  it("lights the server's one-dart bull Ace", () => {
    const ctx = contextAfter([dart(25, "INNER_BULL")]);
    expect(ctx.pointLabelFor("p1")).toBe("15");
    expect(ctx.previewSegments()[0]?.status).toBe("hit");
  });
});
