import {
  finalLine,
  observationsOf,
  seatIn,
  valueCell,
} from "@lib/stats/replay-presenters/shared";
import { prisonerDartResults } from "@modules/game/prisoner.engine.module";
import type { PrisonerEngineConfig, ReplayPresenter } from "@lib/types";
import type {
  FollowTheLeaderSeatState,
  FollowTheLeaderState,
  PrisonerSeatState,
  PrisonerState,
  TurnFact,
} from "@modules/types";

/**
 * What one Follow the Leader turn did: `Keep`, `Fail` when the thrower lost
 * a life, `Retry` when a setting dart landed off the board and is thrown
 * again, `Set` when it set the target, else `Match`.
 */
function followTheLeaderResult(
  turn: TurnFact,
  before: FollowTheLeaderState,
  after: FollowTheLeaderState,
): string {
  if (turn.kept) return "Keep";
  const ref = turn.participantRef;
  const lost =
    seatIn<FollowTheLeaderSeatState>(after, ref).lives <
    seatIn<FollowTheLeaderSeatState>(before, ref).lives;
  if (lost) return "Fail";
  if (after.leaderRef !== ref) return after.target ? "Match" : "Retry";
  return after.activeParticipantRef === ref ? "Retry" : "Set";
}

/**
 * Follow the Leader, read off the play page: the thrower's lives after the
 * visit and what the visit did; the session line is each seat's lives left.
 */
export const FOLLOW_THE_LEADER: ReplayPresenter = {
  turn({ turn, before, after }) {
    const state = after as FollowTheLeaderState;
    return [
      valueCell(
        "Lives",
        seatIn<FollowTheLeaderSeatState>(state, turn.participantRef).lives,
      ),
      valueCell(
        "Result",
        followTheLeaderResult(turn, before as FollowTheLeaderState, state),
      ),
    ];
  },
  session: (steps) =>
    finalLine<FollowTheLeaderSeatState>(steps, "Lives", (seat) => seat.lives),
};

/**
 * Prisoner, read off the play page: the thrower's darts held after the
 * visit and what each of its darts did; the session line is each seat's
 * darts held.
 */
export const PRISONER: ReplayPresenter = {
  turn({ turn, before, after }, snapshot) {
    return [
      valueCell(
        "Darts",
        seatIn<PrisonerSeatState>(after, turn.participantRef).held,
      ),
      valueCell(
        "Result",
        prisonerDartResults(
          before as PrisonerState,
          turn.participantRef,
          observationsOf(turn),
          snapshot as unknown as PrisonerEngineConfig,
        ).join(", "),
      ),
    ];
  },
  session: (steps) =>
    finalLine<PrisonerSeatState>(steps, "Darts", (seat) => seat.held),
};
