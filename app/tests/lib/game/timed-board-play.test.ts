import { beforeEach, describe, expect, it, vi } from "vitest";

const { runPlayAgain, variantsPlayAgain } = vi.hoisted(() => ({
  runPlayAgain: vi.fn(async () => {}),
  variantsPlayAgain: vi.fn((key: string) => `every setting of ${key}`),
}));
vi.mock("@lib/game/play-lifecycle", async (original) => ({
  ...(await original<object>()),
  runPlayAgain,
  variantsPlayAgain,
}));

import { timedBoardPlay } from "@lib/game/timed-board-play";

const fold = vi.fn((_facts, _config, expired: boolean) => ({ expired }));
const overrides = vi.fn();

function page(key: string | null, extra: object = {}) {
  const play = timedBoardPlay({
    gameTypeKey: "SHANGHAI",
    versions: ["SHANGHAI_V1", "SHANGHAI_V2"],
    plain: ["SHANGHAI_V1"],
    isEngine: (engine): engine is never => engine === "engine",
    fold,
    ...extra,
  });
  const game = {
    rulesetVersionKey: key,
    configSnapshot: { seats: [] } as object | null,
    stages: [],
    turns: [],
  };
  return Object.assign(play, { $store: { game } }) as any;
}

const replayedWith = () => runPlayAgain.mock.calls[0] as unknown as unknown[];

describe("timedBoardPlay", () => {
  beforeEach(() => vi.clearAllMocks());

  it("folds the store's facts, reading an unset clock as running", () => {
    const play = page("SHANGHAI_V2");
    expect(play.state()).toEqual({ expired: false });
    play.$store.game.timerExpired = true;
    expect(play.state()).toEqual({ expired: true });
  });

  it("has no state before the config loads", () => {
    const play = page("SHANGHAI_V2");
    play.$store.game.configSnapshot = null;
    expect(play.state()).toBeNull();
    expect(fold).not.toHaveBeenCalled();
  });

  it("replays the session's version with every setting by default", async () => {
    await page("SHANGHAI_V2").playAgain();
    expect(replayedWith().slice(1, 3)).toEqual(["SHANGHAI", "SHANGHAI_V2"]);
    expect(replayedWith()[4]).toBe("every setting of SHANGHAI_V2");
  });

  it("resends nothing for a plain version, and the game's own overrides when given", async () => {
    await page("SHANGHAI_V1").playAgain();
    expect(replayedWith()[4]).toBeUndefined();
    runPlayAgain.mockClear();
    await page("SHANGHAI_V2", { overrides }).playAgain();
    expect(replayedWith()[4]).toBe(overrides);
  });

  it.each([null, "BASEBALL_V1"])(
    "replays nothing for a version it does not serve (%s)",
    async (key) => {
      await page(key).playAgain();
      expect(runPlayAgain).not.toHaveBeenCalled();
    },
  );
});
