import { describe, it, expect } from "vitest";
import { gotchaLastVisitLabel, gotchaSeatResult } from "@lib/game/gotcha-seats";
import { GotchaEngine } from "@modules/game/gotcha.engine.module";
import { located } from "../../modules/game/support/checkout-observations";
import type { GotchaSnapshot, Seated } from "@lib/types";
import type { DartObservation } from "@modules/types";

const config: Seated<GotchaSnapshot> = {
  target: 301,
  seats: ["A", "B"].map((sideKey, index) => ({
    participantRef: `p${index + 1}`,
    displayName: sideKey,
    sideKey,
    participantTypeKey: "PLAYER" as const,
  })),
};

function turnsAfter(inputs: (number | DartObservation)[]) {
  const engine = new GotchaEngine(config);
  for (const input of inputs) engine.record(input);
  return { turns: engine.facts().turns, state: engine.state() };
}

const t20 = located({
  hitTargetNumber: 20,
  hitZoneKey: "TREBLE",
  locationX: null,
  locationY: null,
});

describe("gotchaLastVisitLabel", () => {
  it("is — before a first visit", () => {
    expect(gotchaLastVisitLabel([], config, "p1")).toBe("—");
  });

  it("reads the points, a zero, a kill and a bust", () => {
    expect(gotchaLastVisitLabel(turnsAfter([60]).turns, config, "p1")).toBe(
      "+60",
    );
    expect(gotchaLastVisitLabel(turnsAfter([60, 0]).turns, config, "p2")).toBe(
      "0",
    );
    expect(
      gotchaLastVisitLabel(turnsAfter([100, 60, 0, 40]).turns, config, "p2"),
    ).toBe("Kill");
    expect(
      gotchaLastVisitLabel(
        turnsAfter([180, 0, 100, 0, 60]).turns,
        config,
        "p1",
      ),
    ).toBe("Bust");
  });

  it("skips the open board visit", () => {
    const { turns } = turnsAfter([60, 0, t20]);
    expect(gotchaLastVisitLabel(turns, config, "p1")).toBe("+60");
  });
});

describe("gotchaSeatResult", () => {
  it("projects the folded seat", () => {
    const { state } = turnsAfter([100, 60, 0, 40]);
    expect(gotchaSeatResult(state.seats[1])).toEqual({
      participantRef: "p2",
      sideKey: "B",
      total: 100,
      visits: 2,
      busts: 0,
      killsMade: 1,
      killsSuffered: 0,
    });
  });
});
