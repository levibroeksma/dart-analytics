import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import { createSession } from "@client/api/sessions";
import { acesPlay } from "@lib/game/aces-play.data";
import { bingoDartsPlay } from "@lib/game/bingo-darts-play.data";
import { bowlsDartsPlay } from "@lib/game/bowls-darts-play.data";
import { mulliganPlay } from "@lib/game/mulligan-play.data";
import { pokerDartsPlay } from "@lib/game/poker-darts-play.data";
import { tennisDartsPlay } from "@lib/game/tennis-darts-play.data";

const CARDS = [
  [1, 3, 5, 7, 9],
  [2, 4, 6, 8, 10],
  [11, 12, 13, 14, 15],
];

/** Each game whose setup sends options the preset does not hold (#1619). */
const GAMES = [
  ["BOWLS_DARTS", bowlsDartsPlay, { target: 15 }],
  ["MULLIGAN", mulliganPlay, { numbers: [19, 18, 17, 16, 15, 14] }],
  ["POKER_DARTS", pokerDartsPlay, { rounds: 9 }],
  ["TENNIS_DARTS", tennisDartsPlay, { sets: 5 }],
  ["ACES", acesPlay, { sets: 3 }],
  ["BINGO_DARTS", bingoDartsPlay, { cards: CARDS }],
] as const;

const SEATS = ["PLAYER", "GUEST", "GUEST"].map((participantTypeKey, index) => ({
  participantRef: `p${index}`,
  displayName: `Seat ${index}`,
  sideKey: "ABC"[index],
  participantTypeKey,
}));

beforeEach(() => {
  vi.mocked(createSession).mockReset().mockRejectedValue(new Error("stop"));
});

describe("Play Again resends the options chosen at setup", () => {
  it.each(GAMES)("%s", async (gameTypeKey, play, options) => {
    const context = Object.assign(play(), {
      $store: {
        game: {
          configSnapshot: { ...options, seats: SEATS },
          templateRef: "tpl-1",
        },
        settings: {},
      },
    });
    await (context as unknown as { playAgain(): Promise<void> }).playAgain();
    const request = vi.mocked(createSession).mock.calls[0]?.[0];
    expect(request?.gameTypeKey).toBe(gameTypeKey);
    expect(request?.config).toMatchObject({ overrides: options });
  });
});
