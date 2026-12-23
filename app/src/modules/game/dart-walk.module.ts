import type { RulesetVersionKey } from "@lib/types";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import type { DartGameSpec } from "./interfaces";
import type {
  DartIntent,
  DartObservation,
  EngineFacts,
  ShellState,
} from "./types";

/**
 * A hand-written game that walks every dart in throw order over one `SHARED`
 * stage (Tennis Darts, Aces, Bowls Darts): the game's `applyDart` moves the
 * state and counts `visitDarts`, closing a visit by resetting it to 0.
 */

const GAME_ENDED = endedRefusal("game has ended");

const inPlay = (state: { status: string }): boolean =>
  state.status === "IN_PROGRESS";

/** Plays every stored dart through `applyDart` while the game is in play, then hands the turn to `throwerOf`'s seat. */
export function walkDarts<
  S extends ShellState & {
    seats: readonly { participantRef: string }[];
  },
>(
  state: S,
  facts: EngineFacts,
  applyDart: (state: S, dart: DartObservation) => void,
  throwerOf: (state: S) => number,
): S {
  for (const dart of facts.turns.flatMap((turn) => turn.darts))
    if (inPlay(state)) applyDart(state, dart);
  state.activeParticipantRef = state.seats[throwerOf(state)].participantRef;
  return state;
}

/**
 * A dart walk's rules for the dart engine shell over one `SHARED` stage: a
 * visit stays open while it holds darts (the game's `applyDart` closes it),
 * and the game ends on the dart that completes it.
 */
export function dartWalkSpec<C, S extends ShellState & { visitDarts: number }>({
  rulesetVersionKey,
  fold,
  applyDart,
  intent = NO_INTENT,
}: {
  rulesetVersionKey: RulesetVersionKey;
  fold: (facts: EngineFacts, config: C) => S;
  applyDart: (state: S, dart: DartObservation) => void;
  /** What a dart aims at: fixed (Lawn Darts' inner bull) or read off the state (Snooker Darts' final colour). */
  intent?: DartIntent | ((state: S) => DartIntent);
}): DartGameSpec<C, S> {
  return {
    rulesetVersionKey,
    stageOwnership: "SHARED",
    fold,
    refusal: (state) => (inPlay(state) ? null : GAME_ENDED),
    intent: (state) => (typeof intent === "function" ? intent(state) : intent),
    isVisitOpen: (turn, state) =>
      inPlay(state) && turn.completedAt === null && state.visitDarts > 0,
    wouldComplete: (state, observation) => {
      if (!inPlay(state)) return false;
      const next = structuredClone(state);
      applyDart(next, observation);
      return next.status === "COMPLETE";
    },
  };
}
