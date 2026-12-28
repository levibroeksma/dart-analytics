import { CRICKET_OBJECTIVES } from "@modules/game/cricket.engine.module";
import { MICKEY_MOUSE_OBJECTIVES } from "@modules/game/mickey-mouse.engine.module";
import { TACTICS_OBJECTIVES } from "@modules/game/tactics.engine.module";
import {
  BATTLESHIP_DARTS,
  BLACKJACK_DARTS,
  GOLD_HUNT,
  HARE_AND_HOUNDS,
  NOUGHTS_AND_CROSSES,
  POKER_DARTS,
  STEEPLECHASE,
} from "@lib/stats/replay-presenters/board-games";
import { DOUBLES } from "@lib/stats/replay-presenters/doubles-training";
import {
  NEIGHBOURS,
  SHOVE_HAPENNY,
} from "@lib/stats/replay-presenters/closing-games";
import {
  BINGO_DARTS,
  marksPresenter,
  MULLIGAN,
} from "@lib/stats/replay-presenters/marks";
import { BOBS27, SCORE_TRAINING } from "@lib/stats/replay-presenters/scoring";
import {
  BASEBALL,
  BOWLING_DARTS,
  BOWLS_DARTS,
  DOLF,
  ENGLISH_CRICKET,
  FOOTBALL_DARTS,
  GOLF_DARTS,
  LAWN_DARTS,
  SNOOKER_DARTS,
  TENNIS_DARTS,
} from "@lib/stats/replay-presenters/sports";
import {
  CASTLE,
  HIGH_AND_LOW,
  KILLER,
  KNOCKOUT,
  OVERS,
  WARFARE,
} from "@lib/stats/replay-presenters/survival";
import {
  AROUND_THE_CLOCK,
  SHANGHAI,
  SINGLES,
} from "@lib/stats/replay-presenters/target-runs";
import {
  ACE,
  BULL_500,
  FIVES,
  GOTCHA,
  INDY_500,
  SCRAM,
  SHOOT_OUT,
} from "@lib/stats/replay-presenters/total-races";
import {
  FOLLOW_THE_LEADER,
  PRISONER,
} from "@lib/stats/replay-presenters/turn-order";
import { FIVE_OH_ONE, LADDER } from "@lib/stats/replay-presenters/x01";
import { isGameTypeKey } from "@lib/game/rulesets/capabilities";
import { stepReplayPresenter } from "@lib/stats/replay-presenters/steps";
import type {
  GameTypeKey,
  LoadedReplayHeader,
  ReplayPresenter,
} from "@lib/types";

/**
 * Each game's replay presenter (D371 decision 8): per turn, the values its
 * play page shows after the visit; per session, its outcome line.
 */
export const REPLAY_PRESENTERS: Record<GameTypeKey, ReplayPresenter> = {
  "501": FIVE_OH_ONE,
  TUOD: LADDER,
  ONE_TWENTY_ONE: LADDER,
  SCORE_TRAINING,
  SINGLES_TRAINING: SINGLES,
  DOUBLES_TRAINING: DOUBLES,
  BOBS27,
  SHANGHAI,
  AROUND_THE_CLOCK,
  CRICKET: marksPresenter(CRICKET_OBJECTIVES.length),
  TACTICS: marksPresenter(TACTICS_OBJECTIVES.length),
  MICKEY_MOUSE: marksPresenter(MICKEY_MOUSE_OBJECTIVES.length),
  BASEBALL,
  KILLER,
  FOLLOW_THE_LEADER,
  PRISONER,
  FIVES,
  ACE,
  BULL_500,
  GOTCHA,
  OVERS,
  KNOCKOUT,
  HIGH_AND_LOW,
  SHOOT_OUT,
  SCRAM,
  STEEPLECHASE,
  MULLIGAN,
  BINGO_DARTS,
  SHOVE_HAPENNY,
  BLACKJACK_DARTS,
  POKER_DARTS,
  NOUGHTS_AND_CROSSES,
  BOWLS_DARTS,
  LAWN_DARTS,
  SNOOKER_DARTS,
  BATTLESHIP_DARTS,
  NEIGHBOURS,
  TENNIS_DARTS,
  ACES: TENNIS_DARTS,
  INDY_500,
  CASTLE,
  ENGLISH_CRICKET,
  HARE_AND_HOUNDS,
  FOOTBALL_DARTS,
  WARFARE,
  GOLD_HUNT,
  GOLF_DARTS,
  BOWLING_DARTS,
  DOLF,
};

/**
 * A session's own presenter (D372 decision 11): a game session picks
 * `REPLAY_PRESENTERS`, a non-game routine step picks `stepReplayPresenter()`
 * off its exercise type and ruleset version together. `null` for a game type
 * or exercise kind this client does not know, which renders the replay
 * without a presenter line rather than throwing.
 */
export function presenterOf(
  header: LoadedReplayHeader,
): ReplayPresenter | null {
  const { gameTypeKey } = header;
  if (gameTypeKey === null) return stepReplayPresenter(header);
  return isGameTypeKey(gameTypeKey) ? REPLAY_PRESENTERS[gameTypeKey] : null;
}
