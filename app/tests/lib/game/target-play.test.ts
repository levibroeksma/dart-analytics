import { describe, expect, it, vi } from "vitest";
import { dictatedBotPlay, targetTapActions } from "@lib/game/target-play";
import type { DartObservation } from "@modules/types";

const miss: DartObservation = {
  hitTargetNumber: null,
  hitZoneKey: "MISS",
  locationX: null,
  locationY: null,
};

type Seat = { participantRef: string; aim: number };
type Config = { offset: number };

const targetOf = (seat: Seat, config: Config) => seat.aim + config.offset;

function page(over: Record<string, unknown> = {}) {
  const observe = vi.fn((_target: number, tap: boolean) => (tap ? miss : null));
  return {
    observe,
    engine: {},
    finished: false,
    commitDart: vi.fn(async () => {}),
    state: () => ({
      activeParticipantRef: "p2",
      seats: [
        { participantRef: "p1", aim: 1 },
        { participantRef: "p2", aim: 5 },
      ],
    }),
    $store: { game: { configSnapshot: { offset: 10 }, turns: [] } },
    ...targetTapActions<Config, Seat, number, boolean>(targetOf, observe),
    ...over,
  };
}

describe("targetTapActions", () => {
  it("commits the tap on the active seat's target", async () => {
    const play = page();
    await play.recordTap(true);
    expect(play.observe).toHaveBeenCalledWith(15, true);
    expect(play.commitDart).toHaveBeenCalledWith(miss);
  });

  it("commits nothing when the tap makes no observation", async () => {
    const play = page();
    await play.recordTap(false);
    expect(play.commitDart).not.toHaveBeenCalled();
  });

  it.each([
    ["without an engine", { engine: null }],
    ["once finished", { finished: true }],
    ["before the state folds", { state: () => null }],
  ])("ignores a tap %s", async (_when, over) => {
    const play = page(over);
    await play.recordTap(true);
    expect(play.commitDart).not.toHaveBeenCalled();
  });
});

describe("dictatedBotPlay", () => {
  it("does nothing without a seated bot", async () => {
    const aim = vi.fn();
    const bot = dictatedBotPlay<Config, Seat>(aim);
    await bot.maybeRunBotVisit.call({
      $store: { game: { seats: [], turns: [], configSnapshot: { offset: 0 } } },
    } as never);
    expect(aim).not.toHaveBeenCalled();
  });
});
