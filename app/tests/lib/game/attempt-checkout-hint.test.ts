import { describe, expect, it } from "vitest";
import { attemptCheckoutHints } from "@lib/game/attempt-checkout-hint";
import type { AttemptHintContext } from "@lib/types";

function page(
  remaining: Record<string, number>,
  enabled = true,
): AttemptHintContext {
  return {
    $store: {
      game: { turns: [], configSnapshot: { maxDartsPerTurn: 3 } },
      checkoutHints: { enabled },
    },
    state: () => ({ activeParticipantRef: "p1" }),
    remainingInAttemptFor: (seatRef) => remaining[seatRef] ?? 0,
    checkoutHintFor: attemptCheckoutHints.checkoutHintFor,
  };
}

describe("attemptCheckoutHints", () => {
  it("reads each seat's own route and the active seat's", () => {
    const play = page({ p1: 40, p2: 32 });
    expect(attemptCheckoutHints.checkoutHintFor.call(play, "p2")).toBe("D16");
    expect(attemptCheckoutHints.checkoutHint.call(play)).toBe("D20");
  });

  it("is blank where no route fits or hints are off", () => {
    expect(attemptCheckoutHints.checkoutHint.call(page({ p1: 169 }))).toBe("");
    expect(
      attemptCheckoutHints.checkoutHint.call(page({ p1: 40 }, false)),
    ).toBe("");
  });
});
