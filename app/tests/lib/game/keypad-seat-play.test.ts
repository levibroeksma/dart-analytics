import { describe, it, expect, vi } from "vitest";

vi.mock("@client/api/sessions");

import { keypadSeatRacePlay } from "@lib/game/keypad-seat-play";

type FakeEngine = {
  record: ReturnType<typeof vi.fn>;
  facts: () => { stages: []; turns: [] };
  isComplete: () => boolean;
};

function page(complete = false) {
  const play = keypadSeatRacePlay(
    {
      gameTypeKey: "X",
      rulesetVersionKey: "GOTCHA_V1",
      isEngine: (_candidate: unknown): _candidate is never => false,
      seatResult: (seat: { participantRef: string }) => seat.participantRef,
    },
    { readout: () => "r" },
  );
  const engine: FakeEngine = {
    record: vi.fn(),
    facts: () => ({ stages: [], turns: [] }),
    isComplete: () => complete,
  };
  const ctx = {
    ...play,
    engine,
    finished: false,
    error: "",
    completionStatus: "succeeded",
    uploadAndCompleteSession: vi.fn(),
    $store: { game: { recordFacts: vi.fn() } },
  };
  return ctx;
}

describe("keypadSeatRacePlay", () => {
  it("keeps the game's readouts beside the shared keypad page", () => {
    const ctx = page();
    expect(ctx.readout()).toBe("r");
    expect(ctx.scoreInput.value).toBe("");
  });

  it("records the typed total as one visit and clears the keypad", async () => {
    const ctx = page();
    ctx.scoreInput.setValue("60");
    await ctx.submitVisit.call(ctx as never);
    expect(ctx.engine.record).toHaveBeenCalledWith(60);
    expect(ctx.scoreInput.value).toBe("");
    expect(ctx.$store.game.recordFacts).toHaveBeenCalled();
    expect(ctx.uploadAndCompleteSession).not.toHaveBeenCalled();
  });

  it("ignores an empty keypad or a finished game", async () => {
    const ctx = page();
    await ctx.submitVisit.call(ctx as never);
    ctx.finished = true;
    ctx.scoreInput.setValue("60");
    await ctx.submitVisit.call(ctx as never);
    expect(ctx.engine.record).not.toHaveBeenCalled();
  });

  it("finishes and uploads when the visit decides the game", async () => {
    const ctx = page(true);
    ctx.scoreInput.setValue("60");
    await ctx.submitVisit.call(ctx as never);
    expect(ctx.finished).toBe(true);
    expect(ctx.uploadAndCompleteSession).toHaveBeenCalled();
  });

  it("shows the engine's refusal and keeps the typed total", async () => {
    const ctx = page();
    ctx.engine.record.mockImplementation(() => {
      throw new Error("nope");
    });
    ctx.scoreInput.setValue("200");
    await ctx.submitVisit.call(ctx as never);
    expect(ctx.error).toBe("nope");
    expect(ctx.scoreInput.value).toBe("200");
  });
});
