import { dolfParLabel } from "@lib/game/dolf-seats";
import { seatPresenter } from "@lib/stats/replay-presenters/shared";
import { sessionRunsOf } from "@modules/game/baseball.engine.module";
import { BOWLING_DARTS_FRAMES } from "@modules/game/bowling-darts.engine.module";
import type {
  BaseballSeatState,
  BowlingDartsSeatState,
  BowlsDartsSeatState,
  DolfSeatState,
  EnglishCricketSeatState,
  FootballDartsSeatState,
  GolfDartsSeatState,
  LawnDartsSeatState,
  SnookerDartsSeatState,
  TennisDartsSeatState,
} from "@modules/types";

/**
 * Baseball Darts, read off the play page: the inning just played, the runs
 * it scored and the running total; the session line is the run total. A timed
 * session leads with the game, and its total runs on over every game.
 */
export const BASEBALL = seatPresenter<BaseballSeatState>(
  (prior, seat) => {
    const total = sessionRunsOf(seat);
    return [
      ...(prior.games
        ? [["Game", prior.games.completed + 1] as [string, number]]
        : []),
      ["Inning", prior.targetIndex + 1],
      ["Runs", total - sessionRunsOf(prior)],
      ["Total", total],
    ];
  },
  "Runs",
  sessionRunsOf,
);

/**
 * English Cricket, read off the play page: the visit's dart total, what it
 * did (`+12` runs batting, `2 wkts` bowling, else `0`) and the thrower's
 * runs; the session line is each seat's runs.
 */
export const ENGLISH_CRICKET = seatPresenter<EnglishCricketSeatState>(
  (prior, seat, turn) => {
    const runs = seat.runs - prior.runs;
    const wickets = seat.wickets - prior.wickets;
    const result =
      wickets > 0
        ? `${wickets} wkt${wickets > 1 ? "s" : ""}`
        : runs > 0
          ? `+${runs}`
          : "0";
    return [
      ["Visit", turn.totalScore],
      ["Result", result],
      ["Runs", seat.runs],
    ];
  },
  "Runs",
  (seat) => seat.runs,
);

/**
 * Football Darts, read off the play page: the goals the visit scored, whether
 * it won the ball, and the thrower's goals; the session line is each seat's
 * goals.
 */
export const FOOTBALL_DARTS = seatPresenter<FootballDartsSeatState>(
  (prior, seat) => {
    return [
      ["Scored", seat.goals - prior.goals],
      ["Ball", seat.possessions > prior.possessions ? "Won" : "—"],
      ["Goals", seat.goals],
    ];
  },
  "Goals",
  (seat) => seat.goals,
);

/**
 * Golf Darts, read off the play page: the hole the visit played, the
 * strokes its last dart banked and the thrower's total over the round after it;
 * the session line is each seat's total.
 */
export const GOLF_DARTS = seatPresenter<GolfDartsSeatState>(
  (prior, seat) => [
    ["Hole", prior.visits >= prior.holes ? "Playoff" : prior.hole],
    ["Strokes", seat.holeStrokes.at(-1) ?? 0],
    ["Total", seat.strokes],
  ],
  "Strokes",
  (seat) => seat.strokes,
);

/**
 * Bowling Darts, read off the play page: the frame the visit bowled, its
 * marks and the thrower's running total after it; the session line is
 * each seat's total.
 */
export const BOWLING_DARTS = seatPresenter<BowlingDartsSeatState>(
  (prior, seat) => [
    ["Frame", prior.frame > BOWLING_DARTS_FRAMES ? "Tie-break" : prior.frame],
    [
      "Marks",
      prior.frame > BOWLING_DARTS_FRAMES
        ? (seat.tieBreaks.at(-1) ?? 0)
        : (seat.frames.at(-1)?.marks.join(" ") ?? "—"),
    ],
    ["Total", seat.total],
  ],
  "Total",
  (seat) => seat.total,
);

/**
 * DOLF, read off the play page: the hole the visit played, its score and
 * the thrower's total after it, both against par; the session line is each
 * seat's total.
 */
export const DOLF = seatPresenter<DolfSeatState>(
  (prior, seat) => [
    ["Hole", prior.hole],
    ["Score", dolfParLabel(seat.holeScores.at(-1) ?? 0)],
    ["Total", dolfParLabel(seat.total)],
  ],
  "Total",
  (seat) => dolfParLabel(seat.total),
);

/**
 * Bowls Darts: the points the visit scored (an end closes on it) and the
 * thrower's score after it; the session line is each side's score.
 */
export const BOWLS_DARTS = seatPresenter<BowlsDartsSeatState>(
  (prior, seat) => [
    ["Points", seat.score - prior.score],
    ["Score", seat.score],
  ],
  "Score",
  (seat) => seat.score,
);

/**
 * Lawn Darts: the visit's ringers and the thrower's total after it (a round
 * settles on seat 2's visit); the session line is each side's total.
 */
export const LAWN_DARTS = seatPresenter<LawnDartsSeatState>(
  (prior, seat) => [
    ["Ringers", seat.ringers - prior.ringers],
    ["Score", seat.score],
  ],
  "Score",
  (seat) => seat.score,
);

/**
 * Snooker Darts: a turn is a break, so its balls potted and the points it
 * scored (a foul's points land on the opponent); the session line is each
 * side's total.
 */
export const SNOOKER_DARTS = seatPresenter<SnookerDartsSeatState>(
  (prior, seat) => [
    ["Pots", seat.reds + seat.colours - prior.reds - prior.colours],
    ["Break", seat.score - prior.score],
  ],
  "Score",
  (seat) => seat.score,
);

/**
 * Tennis Darts and Aces: the thrower's visit total (half-only in Tennis Darts) and its points won
 * after it; the session line is each side's sets.
 */
export const TENNIS_DARTS = seatPresenter<TennisDartsSeatState>(
  (_prior, seat) => [
    ["Visit", seat.visitTotal ?? 0],
    ["Points", seat.pointsWon],
  ],
  "Sets",
  (seat) => seat.sets,
);
