import type { BoardTarget } from "@modules/types";
import type { ThrowIntent } from "./types";

export interface DartRng {
  uniform(): number;
  gaussianPair(): [number, number];
}

/**
 * Read-only view a dictated-target ruleset hands the strategy: the one
 * `BoardTarget` its own progression currently points at. The app's adapter
 * resolves this from engine state (`targetAt(path, seat.targetIndex)`); the
 * strategy never reads seat state or engine state itself.
 */
export interface DictatedView {
  target: BoardTarget;
}

/**
 * Read-only view a checkout-routing ruleset hands the strategy: the seat's
 * own remaining score, and the checkout route for it — `checkoutPathFor()`,
 * computed by the page adapter every time this is built, since
 * `modules/dartbot/*` may not import ruleset math (`08-DartBot.md` §Import
 * direction). `null` when no route exists (a bogey number, or above 170).
 * `openingTarget` is present while the seat still has to open its leg, and
 * the bot then aims at nothing else.
 */
export interface X01View {
  remaining: number;
  checkoutPath: readonly string[] | null;
  openingTarget?: ThrowIntent;
}

/**
 * One objective in a marks game, as the strategy sees it: the board number
 * (the bull is 25) and each seat's marks on it, capped at three. The app
 * adapter flattens engine state into this.
 */
interface MarksObjectiveView {
  targetNumber: number;
  own: number;
  opponent: number;
}

/**
 * Read-only view a marks ruleset hands the strategy: every objective in the
 * order the bot prefers to attack it, with the bot's own and its opponent's
 * marks, plus both sides' points so the strategy can stop scoring once ahead.
 */
export interface MarksView {
  ownPoints: number;
  opponentPoints: number;
  objectives: readonly MarksObjectiveView[];
}
