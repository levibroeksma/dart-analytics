import { MARKS_TO_CLOSE } from "@modules/game/marks-close.module";
import { steeplechaseReachedLabel } from "@lib/game/steeplechase-seats";
import { mulliganReachedLabel } from "@lib/game/mulligan-seats";
import { closedCount } from "@modules/game/bingo-darts.engine.module";
import { closedBeds } from "@modules/game/shove-hapenny.engine.module";
import { bedMarks } from "@lib/game/shove-hapenny-seats";
import { blackjackRankLabel } from "@lib/game/blackjack-darts-seats";
import { blackjackTotal } from "@modules/game/blackjack-darts.engine.module";
import { pokerHandLabel } from "@lib/game/poker-darts-seats";
import { sessionRunsOf } from "@modules/game/baseball.engine.module";
import { bull500Unlocked } from "@modules/game/bull-500.engine.module";
import { gotchaVisitResult } from "@modules/game/gotcha.engine.module";
import { oversResultLabel } from "@lib/game/overs-seats";
import { knockoutResultLabel } from "@lib/game/knockout-seats";
import { highAndLowResultLabel } from "@lib/game/high-and-low-seats";
import { indy500VisitResult } from "@modules/game/indy-500.engine.module";
import { goldHuntVisitResult } from "@modules/game/gold-hunt.engine.module";
import { GOLF_DARTS_HOLES } from "@modules/game/golf-darts.engine.module";
import { BOWLING_DARTS_FRAMES } from "@modules/game/bowling-darts.engine.module";
import {
  NEIGHBOURS_TARGETS,
  targetsMarked,
} from "@modules/game/neighbours.engine.module";
import { dolfParLabel } from "@lib/game/dolf-seats";
import { doublesPathTargetLabel } from "@lib/game/doubles-path-play";
import { dartExerciseKindOf } from "@lib/stats/section-registry";
import {
  STEP_METRIC_SPECS,
  stepMetrics,
} from "@modules/stats/step-metrics.module";
import {
  activeTargetOf as clockTargetOf,
  applyAroundTheClockDart,
  isClockHit,
  rulesOf,
} from "@modules/game/around-the-clock.engine.module";
import {
  boardTargetLabel,
  doublesPath,
  targetAt,
} from "@modules/game/board-progression.module";
import { checkoutAttemptCount } from "@modules/game/checkout-bust.module";
import {
  CRICKET_OBJECTIVES,
  effectiveMarks,
} from "@modules/game/cricket.engine.module";
import { dartsFromOpening, x01RulesOf } from "@modules/game/x01-rules.module";
import { TACTICS_OBJECTIVES } from "@modules/game/tactics.engine.module";
import { MICKEY_MOUSE_OBJECTIVES } from "@modules/game/mickey-mouse.engine.module";
import { prisonerDartResults } from "@modules/game/prisoner.engine.module";
import { foldSeatSteps } from "@modules/game/seat-state.module";
import { activeTargetOf as shanghaiTargetOf } from "@modules/game/shanghai.engine.module";
import {
  activeTargetOf as singlesTargetOf,
  applySinglesTrainingDart,
  bestRunOf,
} from "@modules/game/singles-training.engine.module";
import type {
  AroundTheClockEngineConfig,
  PrisonerEngineConfig,
  DoublesTrainingSnapshot,
  GameTypeKey,
} from "@lib/types";
import type {
  AroundTheClockSeatState,
  BaseballSeatState,
  Bobs27SeatState,
  MarksDuelSeat,
  DartExerciseKind,
  DartObservation,
  DoublesTrainingSeatState,
  EngineFacts,
  FiveOhOneSeatState,
  FiveOhOneState,
  FollowTheLeaderSeatState,
  FollowTheLeaderState,
  AceSeatState,
  FivesSeatState,
  Bull500SeatState,
  CastleSeatState,
  EnglishCricketSeatState,
  HareAndHoundsSeatState,
  FootballDartsSeatState,
  WarfareSeatState,
  GoldHuntSeatState,
  GolfDartsSeatState,
  BowlingDartsSeatState,
  DolfSeatState,
  GotchaSeatState,
  OversSeatState,
  KnockoutSeatState,
  HighAndLowSeatState,
  ShootOutSeatState,
  ScramSeatState,
  SteeplechaseSeatState,
  MulliganSeatState,
  BingoDartsSeatState,
  ShoveHapennySeatState,
  NoughtsAndCrossesSeatState,
  BowlsDartsSeatState,
  LawnDartsSeatState,
  SnookerDartsSeatState,
  BattleshipDartsSeatState,
  NeighboursSeatState,
  TennisDartsSeatState,
  BlackjackDartsSeatState,
  BlackjackDartsState,
  PokerDartsSeatState,
  Indy500SeatState,
  KillerSeatState,
  MultiSeatState,
  OneTwentyOneSeatState,
  ScoreTrainingSeatState,
  SeatState,
  ShanghaiSeatState,
  SinglesTrainingSeatState,
  PrisonerSeatState,
  PrisonerState,
  TuodSeatState,
  TurnFact,
} from "@modules/types";
import type {
  ReplayCell,
  ReplayMark,
  ReplayPresenter,
  ReplaySessionLine,
  ReplaySnapshot,
  ReplayStep,
} from "./types";

type SinglesConfig = Parameters<typeof applySinglesTrainingDart>[0];

/** A seat whose game has a ladder target and an in-attempt countdown (121, TUOD). */
type LadderSeatState = OneTwentyOneSeatState | TuodSeatState;

const EMPTY_LINE: ReplaySessionLine = { entries: [], curves: [] };

function seatsOf<TSeat extends SeatState>(state: unknown): readonly TSeat[] {
  return (state as MultiSeatState<TSeat>).seats;
}

/**
 * The seat `participantId` holds in a replayed state.
 * @throws when it holds none -- `foldReplay` only yields steps whose every
 *   turn's participant is seated.
 */
function seatIn<TSeat extends SeatState>(
  state: unknown,
  participantId: string,
): TSeat {
  const seat = seatsOf<TSeat>(state).find(
    (candidate) => candidate.participantRef === participantId,
  );
  if (!seat) throw new Error(`No seat for participant ${participantId}.`);
  return seat;
}

function valueCell(label: string, value: string | number): ReplayCell {
  return { kind: "value", label, value: String(value) };
}

function hitsCell(hits: readonly boolean[]): ReplayCell {
  return {
    kind: "marks",
    label: "Hits",
    marks: hits.map((hit): ReplayMark => (hit ? "hit" : "miss")),
  };
}

/** A seat's final progress: the target it stopped at, or its finished status. */
function progressLabel(status: string, target: string): string {
  return status === "IN_PROGRESS"
    ? target
    : status.charAt(0) + status.slice(1).toLowerCase();
}

function observationsOf(turn: TurnFact): DartObservation[] {
  return turn.darts.map((dart) => ({
    hitTargetNumber: dart.hitTargetNumber,
    hitZoneKey: dart.hitZoneKey,
    locationX: dart.locationX,
    locationY: dart.locationY,
  }));
}

/** One entry per seat, read off the state after the session's last loaded turn. */
function finalLine<TSeat extends SeatState>(
  steps: readonly ReplayStep[],
  label: string,
  read: (seat: TSeat) => string | number,
): ReplaySessionLine {
  const last = steps.at(-1);
  if (!last) return EMPTY_LINE;
  return {
    entries: seatsOf<TSeat>(last.after).map((seat) => ({
      participantId: seat.participantRef,
      label,
      value: String(read(seat)),
    })),
    curves: [],
  };
}

/** Legs won across every set so far — rises by one on every leg win, set boundaries included. */
export function legsWonIn(state: unknown): number {
  return (state as FiveOhOneState).sets.reduce(
    (sum, set) => sum + Object.values(set.legsWon).reduce((a, b) => a + b, 0),
    0,
  );
}

/**
 * A seated game's presenter read off the play page: `cells` from the
 * thrower's seat before and after the visit, as label/value pairs; the session
 * line is each seat's `label` read by `read`.
 */
function seatPresenter<TSeat extends SeatState>(
  cells: (
    prior: TSeat,
    seat: TSeat,
    turn: TurnFact,
  ) => [string, string | number][],
  label: string,
  read: (seat: TSeat) => string | number,
): ReplayPresenter {
  return {
    turn({ turn, before, after }) {
      const prior = seatIn<TSeat>(before, turn.participantRef);
      const seat = seatIn<TSeat>(after, turn.participantRef);
      return cells(prior, seat, turn).map(([name, value]) =>
        valueCell(name, value),
      );
    },
    session: (steps) => finalLine<TSeat>(steps, label, read),
  };
}

/**
 * 501, read as `five-oh-one-play.data.ts` does (`remainingScoreFor`,
 * `legsWonFor`). A bust is the visit its engine counted as zero though its
 * darts scored (`checkoutAttemptCount`), so a keypad visit, which has no
 * darts, is never flagged a bust. A visit that leaves its seat closed without
 * an opening dart reads "Not open" instead.
 */
const FIVE_OH_ONE: ReplayPresenter = {
  turn({ turn, after }, snapshot) {
    const seat = seatIn<FiveOhOneSeatState>(after, turn.participantRef);
    const remaining = valueCell("Remaining", seat.remainingScore);
    const { inRule } = x01RulesOf(snapshot as Parameters<typeof x01RulesOf>[0]);
    if (seat.isClosed && dartsFromOpening(turn.darts, inRule).length === 0) {
      return [remaining, { kind: "flag", label: "Not open" }];
    }
    return checkoutAttemptCount([turn]) > 0
      ? [remaining, { kind: "flag", label: "Bust" }]
      : [remaining];
  },
  session(steps) {
    const legWins = steps.filter(
      ({ before, after }) => legsWonIn(after) > legsWonIn(before),
    );
    return {
      entries: legWins.map(({ turn }, index) => ({
        participantId: turn.participantRef,
        label: `Leg ${index + 1}`,
        value: "Won",
      })),
      curves: [],
    };
  },
};

/** 121 and TUOD, read as their play pages do (`currentTargetLabelFor`, `remainingInAttemptFor`). */
const LADDER: ReplayPresenter = {
  turn({ turn, after }) {
    const seat = seatIn<LadderSeatState>(after, turn.participantRef);
    return [
      valueCell("Target", seat.currentTarget),
      valueCell("Remaining", seat.remainingInAttempt),
    ];
  },
  session: (steps) =>
    finalLine<LadderSeatState>(
      steps,
      "Final target",
      (seat) => seat.currentTarget,
    ),
};

/** Whether some seat's points differ from its summed visit totals, as a variant that re-scores darts makes them. */
function hasVariantPoints(steps: readonly ReplayStep[]): boolean {
  const last = steps.at(-1);
  if (!last) return false;
  return seatsOf<ScoreTrainingSeatState>(last.after).some((seat) => {
    const boardTotal = steps
      .filter(({ turn }) => turn.participantRef === seat.participantRef)
      .reduce((total, { turn }) => total + (turn.totalScore ?? 0), 0);
    return seat.totalScore !== boardTotal;
  });
}

/** Score Training, read as `score-training-play.data.ts` does (`totalScoreFor`). Its session line shows points only when they differ from the board totals the replay's summary tiles already show. */
const SCORE_TRAINING: ReplayPresenter = {
  turn({ turn, after }) {
    const seat = seatIn<ScoreTrainingSeatState>(after, turn.participantRef);
    return [valueCell("Total", seat.totalScore)];
  },
  session: (steps) =>
    hasVariantPoints(steps)
      ? finalLine<ScoreTrainingSeatState>(
          steps,
          "Points",
          (seat) => seat.totalScore,
        )
      : EMPTY_LINE,
};

/**
 * Bob's 27, read as `bobs27-play.data.ts` does (the seat's `score`). The
 * session curve is each seat's score after every visit it threw.
 */
const BOBS27: ReplayPresenter = {
  turn({ turn, after }) {
    const seat = seatIn<Bobs27SeatState>(after, turn.participantRef);
    return [valueCell("Score", seat.score)];
  },
  session(steps) {
    const line = finalLine<Bobs27SeatState>(
      steps,
      "Score",
      (seat) => seat.score,
    );
    return {
      entries: line.entries,
      curves: line.entries.map(({ participantId }) => ({
        participantId,
        points: steps
          .filter(({ turn }) => turn.participantRef === participantId)
          .map(({ after }) => seatIn<Bobs27SeatState>(after, participantId))
          .map((seat) => seat.score),
      })),
    };
  },
};

/**
 * Singles Training, read as `singles-training-play.data.ts` does
 * (`currentTargetLabelFor`; a dart is a hit when it scored, as its preview
 * marks it), each dart replayed from the seat's state before the visit. The
 * replay drops a timed seat's `runs`, so a run that ends on the visit keeps
 * its points instead of restarting at zero.
 */
const SINGLES: ReplayPresenter = {
  turn({ turn, before, after }, snapshot) {
    const config = snapshot as unknown as SinglesConfig;
    const { runs, ...run } = seatIn<SinglesTrainingSeatState>(
      before,
      turn.participantRef,
    );
    const steps = foldSeatSteps<SinglesTrainingSeatState>(
      observationsOf(turn),
      run,
      (state, observation) =>
        applySinglesTrainingDart(config, state, observation),
    );
    const seat = seatIn<SinglesTrainingSeatState>(after, turn.participantRef);
    return [
      ...(runs ? [valueCell("Run", runs.ended + 1)] : []),
      valueCell("Target", boardTargetLabel(singlesTargetOf(seat, config))),
      hitsCell(
        steps.map((step) => step.after.totalPoints > step.before.totalPoints),
      ),
    ];
  },
  session(steps, snapshot) {
    const config = snapshot as unknown as SinglesConfig;
    const last = steps.at(-1)?.after;
    if (last && seatsOf<SinglesTrainingSeatState>(last)[0]?.runs)
      return finalLine<SinglesTrainingSeatState>(steps, "Best run", bestRunOf);
    return finalLine<SinglesTrainingSeatState>(steps, "Progress", (seat) =>
      progressLabel(
        seat.status,
        boardTargetLabel(singlesTargetOf(seat, config)),
      ),
    );
  },
};

/** A Doubles seat's active target, labelled as `currentTargetLabelFor` does ("D16", "BULL"). */
function doublesTargetLabel(
  seat: DoublesTrainingSeatState,
  snapshot: ReplaySnapshot,
): string {
  const config = snapshot as unknown as DoublesTrainingSnapshot;
  return doublesPathTargetLabel(
    targetAt(doublesPath(config.targetOrder), seat.targetIndex),
  );
}

/**
 * The outcome `turn` itself recorded: the one its seat's `outcomes` gained
 * across it, or `undefined` for a visit that ended before it resolved (no
 * hit and fewer than three darts), which records none.
 */
function visitOutcome(
  { turn, before }: ReplayStep,
  seat: DoublesTrainingSeatState,
): DoublesTrainingSeatState["outcomes"][number] | undefined {
  const earlier = seatIn<DoublesTrainingSeatState>(before, turn.participantRef);
  return seat.outcomes.length > earlier.outcomes.length
    ? seat.outcomes.at(-1)
    : undefined;
}

/**
 * Doubles Training, read as `doubles-training-play.data.ts` does
 * (`currentTargetLabelFor`, the seat's `outcomes`): the hit dart is the one
 * the visit's own recorded outcome names, and a visit that recorded none
 * marks every dart a miss. Untimed Easy shows the target the seat moved on
 * to; every other session shows the target the visit was thrown at.
 */
const DOUBLES: ReplayPresenter = {
  turn(step, snapshot) {
    const { turn, after } = step;
    const seat = seatIn<DoublesTrainingSeatState>(after, turn.participantRef);
    const outcome = visitOutcome(step, seat);
    const { mode, durationType } =
      snapshot as unknown as DoublesTrainingSnapshot;
    const shown =
      (mode === "EASY" && !durationType) || !outcome
        ? seat
        : { ...seat, targetIndex: outcome.targetIndex };
    return [
      valueCell("Target", doublesTargetLabel(shown, snapshot)),
      hitsCell(
        turn.darts.map((dart) => outcome?.hitDartNumber === dart.sequence),
      ),
    ];
  },
  session: (steps, snapshot) =>
    finalLine<DoublesTrainingSeatState>(steps, "Progress", (seat) =>
      progressLabel(seat.status, doublesTargetLabel(seat, snapshot)),
    ),
};

/**
 * Shanghai, read as `shanghai-play.data.ts` does (`currentTargetLabelFor`;
 * a dart is a hit when it landed on the round's number).
 */
const SHANGHAI: ReplayPresenter = {
  turn({ turn, before, after }) {
    const aimed = shanghaiTargetOf(
      seatIn<ShanghaiSeatState>(before, turn.participantRef),
    );
    const seat = seatIn<ShanghaiSeatState>(after, turn.participantRef);
    return [
      valueCell("Target", boardTargetLabel(shanghaiTargetOf(seat))),
      hitsCell(
        turn.darts.map(
          (dart) =>
            aimed.kind === "NUMBER" && dart.hitTargetNumber === aimed.number,
        ),
      ),
    ];
  },
  session: (steps) =>
    finalLine<ShanghaiSeatState>(steps, "Progress", (seat) =>
      progressLabel(seat.status, boardTargetLabel(shanghaiTargetOf(seat))),
    ),
};

/**
 * Around the Clock, read as `around-the-clock-play.data.ts` does
 * (`labelOf`; `replayHits` judges each dart against the target active when
 * it was thrown), each dart replayed from the seat's state before the visit.
 */
const AROUND_THE_CLOCK: ReplayPresenter = {
  turn({ turn, before, after }, snapshot) {
    const config = snapshot as unknown as AroundTheClockEngineConfig;
    const rules = rulesOf(config);
    const steps = foldSeatSteps(
      observationsOf(turn),
      seatIn<AroundTheClockSeatState>(before, turn.participantRef),
      (state, observation) =>
        applyAroundTheClockDart(state, observation, rules),
    );
    const seat = seatIn<AroundTheClockSeatState>(after, turn.participantRef);
    return [
      valueCell("Target", boardTargetLabel(clockTargetOf(seat, config))),
      ...(seat.lives === undefined ? [] : [valueCell("Lives", seat.lives)]),
      hitsCell(
        steps.map((step) =>
          isClockHit(
            rules,
            clockTargetOf(step.before, config),
            step.observation,
          ),
        ),
      ),
    ];
  },
  session(steps, snapshot) {
    const config = snapshot as unknown as AroundTheClockEngineConfig;
    return finalLine<AroundTheClockSeatState>(steps, "Progress", (seat) =>
      progressLabel(seat.status, boardTargetLabel(clockTargetOf(seat, config))),
    );
  },
};

/** Runs a marks seat has closed out against the clock; 0 for an untimed seat. */
function finishedRuns(seat: MarksDuelSeat): number {
  return seat.runs?.finished.length ?? 0;
}

/**
 * Cricket, Tactics and Mickey Mouse, read off the play page: after each visit, the seat's
 * capped marks and closed objectives, plus points for two seats; the session
 * line is darts thrown, or points for two seats. Against the clock a visit
 * also names its run, the visit that closes a run shows it closed out rather
 * than the next one's clean board, and the session line is the runs finished.
 */
function marksPresenter(objectiveCount: number): ReplayPresenter {
  return {
    turn({ turn, before, after }) {
      const seat = seatIn<MarksDuelSeat>(after, turn.participantRef);
      const run = finishedRuns(seatIn(before, turn.participantRef));
      const marks =
        finishedRuns(seat) > run
          ? seat.marks.map(() => MARKS_TO_CLOSE)
          : seat.marks;
      const closed = marks.filter((count) => count === MARKS_TO_CLOSE).length;
      const cells = [
        ...(seat.runs ? [valueCell("Run", run + 1)] : []),
        valueCell("Marks", effectiveMarks({ ...seat, marks })),
        valueCell("Closed", `${closed}/${objectiveCount}`),
      ];
      return seatsOf<MarksDuelSeat>(after).length > 1
        ? [...cells, valueCell("Points", seat.points)]
        : cells;
    },
    session(steps) {
      const last = steps.at(-1);
      const seats = last ? seatsOf<MarksDuelSeat>(last.after) : [];
      if (seats[0]?.runs) {
        return finalLine<MarksDuelSeat>(steps, "Runs", finishedRuns);
      }
      const duel = seats.length > 1;
      return finalLine<MarksDuelSeat>(
        steps,
        duel ? "Points" : "Darts",
        (seat) => (duel ? seat.points : seat.dartsThrown),
      );
    },
  };
}

const CRICKET = marksPresenter(CRICKET_OBJECTIVES.length);
const TACTICS = marksPresenter(TACTICS_OBJECTIVES.length);
const MICKEY_MOUSE = marksPresenter(MICKEY_MOUSE_OBJECTIVES.length);

/**
 * Baseball Darts, read off the play page: the inning just played, the runs
 * it scored and the running total; the session line is the run total. A timed
 * session leads with the game, and its total runs on over every game.
 */
const BASEBALL = seatPresenter<BaseballSeatState>(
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
 * Killer, read off the play page: the thrower's lives after the visit and the
 * lives it took; the session line is each seat's lives left.
 */
const KILLER = seatPresenter<KillerSeatState>(
  (prior, seat) => {
    return [
      ["Lives", seat.lives],
      ["Taken", seat.livesTaken - prior.livesTaken],
    ];
  },
  "Lives",
  (seat) => seat.lives,
);

/**
 * Castle, read off the play page: the thrower's bricks after the visit, the
 * bricks it built and the bricks it removed from the other castle; the
 * session line is each seat's bricks.
 */
const CASTLE = seatPresenter<CastleSeatState>(
  (prior, seat) => {
    return [
      ["Bricks", seat.bricks],
      ["Built", seat.built - prior.built],
      ["Removed", seat.removed - prior.removed],
    ];
  },
  "Bricks",
  (seat) => seat.bricks,
);

/**
 * English Cricket, read off the play page: the visit's dart total, what it
 * did (`+12` runs batting, `2 wkts` bowling, else `0`) and the thrower's
 * runs; the session line is each seat's runs.
 */
const ENGLISH_CRICKET = seatPresenter<EnglishCricketSeatState>(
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
 * Hare and Hounds, read off the play page: the steps the visit moved, the
 * number the thrower stands on after it and its steps; the session line is
 * each seat's steps.
 */
const HARE_AND_HOUNDS = seatPresenter<HareAndHoundsSeatState>(
  (prior, seat) => {
    return [
      ["Moved", seat.steps - prior.steps],
      ["On", seat.number],
      ["Steps", seat.steps],
    ];
  },
  "Steps",
  (seat) => seat.steps,
);

/**
 * Football Darts, read off the play page: the goals the visit scored, whether
 * it won the ball, and the thrower's goals; the session line is each seat's
 * goals.
 */
const FOOTBALL_DARTS = seatPresenter<FootballDartsSeatState>(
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
 * Warfare, read off the play page: the enemy soldiers the visit took, own
 * soldiers it lost to friendly fire, and the thrower's soldiers left; the
 * session line is each seat's soldiers left.
 */
const WARFARE = seatPresenter<WarfareSeatState>(
  (prior, seat) => [
    ["Taken", seat.taken - prior.taken],
    ["Own lost", seat.friendlyFire - prior.friendlyFire],
    ["Soldiers", seat.alive.length],
  ],
  "Soldiers",
  (seat) => seat.alive.length,
);

/**
 * Gold Hunt, read off the play page: `Gold`, `Wrap` or `0` for the visit,
 * and the thrower's running score and gold after it; the session line is
 * each seat's gold.
 */
const GOLD_HUNT = seatPresenter<GoldHuntSeatState>(
  (prior, seat) => [
    ["Result", goldHuntVisitResult(prior, seat)],
    ["Score", seat.running],
    ["Gold", seat.gold],
  ],
  "Gold",
  (seat) => seat.gold,
);

/**
 * Golf Darts, read off the play page: the hole the visit played, the
 * strokes its last dart banked and the thrower's nine-hole total after it;
 * the session line is each seat's total.
 */
const GOLF_DARTS = seatPresenter<GolfDartsSeatState>(
  (prior, seat) => [
    ["Hole", prior.visits >= GOLF_DARTS_HOLES ? "Playoff" : prior.hole],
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
const BOWLING_DARTS = seatPresenter<BowlingDartsSeatState>(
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
const DOLF = seatPresenter<DolfSeatState>(
  (prior, seat) => [
    ["Hole", prior.hole],
    ["Score", dolfParLabel(seat.holeScores.at(-1) ?? 0)],
    ["Total", dolfParLabel(seat.total)],
  ],
  "Total",
  (seat) => dolfParLabel(seat.total),
);

/**
 * A running-total race read off the play page: the visit's figure (its dart
 * sum unless `visit` says otherwise), what `result` says it did, and the
 * running total; the session line is each seat's total.
 */
function totalRacePresenter<TSeat extends SeatState & { total: number }>(
  result: (turn: TurnFact, prior: TSeat, seat: TSeat) => string,
  visit: (turn: TurnFact, prior: TSeat, seat: TSeat) => number = (turn) =>
    turn.totalScore,
): ReplayPresenter {
  return seatPresenter<TSeat>(
    (prior, seat, turn) => [
      ["Visit", visit(turn, prior, seat)],
      ["Result", result(turn, prior, seat)],
      ["Total", seat.total],
    ],
    "Total",
    (seat) => seat.total,
  );
}

/**
 * Fives: `Void` for an off-board dart, `Bust` for an overshoot, else the
 * fives points the visit booked (`0` when its total does not divide by 5).
 */
const FIVES = totalRacePresenter<FivesSeatState>((_turn, prior, seat) => {
  if (seat.voids > prior.voids) return "Void";
  if (seat.busts > prior.busts) return "Bust";
  const booked = seat.total - prior.total;
  return booked > 0 ? `+${booked}` : "0";
});

/**
 * Ace, read off the play page: the visit's board total, the Ace points it
 * booked on the round's target and the running total; the session line is
 * each seat's total.
 */
const ACE: ReplayPresenter = {
  turn({ turn, before, after }) {
    const prior = seatIn<AceSeatState>(before, turn.participantRef);
    const seat = seatIn<AceSeatState>(after, turn.participantRef);
    const booked = seat.total - prior.total;
    return [
      valueCell("Visit", turn.totalScore),
      valueCell("Result", booked > 0 ? `+${booked}` : "0"),
      valueCell("Total", seat.total),
    ];
  },
  session: (steps) =>
    finalLine<AceSeatState>(steps, "Total", (seat) => seat.total),
};

/**
 * Shoot Out: the numbers the visit closed, the points it booked (hits times
 * the open count) and the running total; the session line is each total.
 */
const SHOOT_OUT = seatPresenter<ShootOutSeatState>(
  (prior, seat) => [
    ["Closed", seat.closed.slice(prior.closed.length).join(" ") || "—"],
    ["Points", seat.total - prior.total],
    ["Total", seat.total],
  ],
  "Total",
  (seat) => seat.total,
);

/**
 * Scram: the role the thrower held for the visit, the points it scored (a
 * Stopper's visit scores none) and the running total; the session line is
 * each Scorer total.
 */
const SCRAM = seatPresenter<ScramSeatState>(
  (prior, seat) => [
    ["Role", prior.role === "STOPPER" ? "Stopper" : "Scorer"],
    ["Points", seat.total - prior.total],
    ["Total", seat.total],
  ],
  "Total",
  (seat) => seat.total,
);

/**
 * Steeplechase: the segment the visit faced, whether it cleared it (`Clear`,
 * `Miss`, `Out` on the third blank) and the segments cleared after it; the
 * session line is each seat's segments cleared.
 */
const STEEPLECHASE = seatPresenter<SteeplechaseSeatState>(
  (prior, seat) => [
    ["Segment", steeplechaseReachedLabel(prior)],
    [
      "Result",
      seat.cleared > prior.cleared
        ? "Clear"
        : seat.status === "OUT"
          ? "Out"
          : "Miss",
    ],
    ["Cleared", seat.cleared],
  ],
  "Cleared",
  (seat) => seat.cleared,
);

/**
 * Mulligan: the target the visit started on, the marks it made and the
 * numbers closed after it; the session line is each seat's numbers closed.
 */
const MULLIGAN = seatPresenter<MulliganSeatState>(
  (prior, seat) => [
    ["Target", mulliganReachedLabel(prior)],
    ["Marks", seat.hits - prior.hits],
    ["Closed", seat.closed],
  ],
  "Closed",
  (seat) => seat.closed,
);

/**
 * Bingo Darts: the marks the visit put on the thrower's card and the numbers
 * closed after it, of five; the session line is each seat's numbers closed.
 */
const BINGO_DARTS = seatPresenter<BingoDartsSeatState>(
  (prior, seat) => [
    ["Marks", effectiveMarks(seat) - effectiveMarks(prior)],
    ["Closed", `${closedCount(seat)}/5`],
  ],
  "Closed",
  (seat) => closedCount(seat),
);

/**
 * Shove Ha'penny: the marks the visit put on the thrower's beds, the marks it
 * gifted, and the beds closed after it, of nine; the session line is each
 * seat's beds closed.
 */
const SHOVE_HAPENNY = seatPresenter<ShoveHapennySeatState>(
  (prior, seat) => [
    ["Marks", bedMarks(seat) - bedMarks(prior)],
    ["Gifted", seat.gifted - prior.gifted],
    ["Closed", `${closedBeds(seat)}/9`],
  ],
  "Closed",
  (seat) => closedBeds(seat),
);

/** The hand a Blackjack Darts turn ended on: `—` while its visit is unfinished. */
function blackjackHandLabel(seat: BlackjackDartsSeatState): string {
  const isThrowing = seat.darts > 0 && !seat.done;
  if (isThrowing || seat.lastHand === null) return "—";
  return blackjackRankLabel(seat.lastHand.rank, seat.lastHand.total);
}

/**
 * Blackjack Darts: the visit's total and its hand once the visit is over
 * (`Blackjack`, `21`, `Bust`); the session line is each seat's rounds won, or
 * its total in a game of one round.
 */
const BLACKJACK_DARTS: ReplayPresenter = {
  turn({ turn, after }) {
    const seat = seatIn<BlackjackDartsSeatState>(after, turn.participantRef);
    return [
      valueCell("Total", blackjackTotal(turn.darts)),
      valueCell("Hand", blackjackHandLabel(seat)),
    ];
  },
  session(steps) {
    const { rounds } = steps.at(-1)!.after as BlackjackDartsState;
    return finalLine<BlackjackDartsSeatState>(
      steps,
      rounds > 1 ? "Rounds" : "Total",
      (seat) => seat.roundsWon ?? seat.total,
    );
  },
};

/**
 * Poker Darts: the seat's points (rounds won) and its hand once the visit is
 * over (`Full house · 3`); the session line is each seat's points.
 */
const POKER_DARTS = seatPresenter<PokerDartsSeatState>(
  (_prior, seat) => [
    ["Points", seat.points],
    ["Hand", pokerHandLabel(seat.hand)],
  ],
  "Points",
  (seat) => seat.points,
);

/**
 * Noughts and Crosses: the squares the visit claimed and the thrower's
 * squares after it; the session line is each side's squares.
 */
const NOUGHTS_AND_CROSSES = seatPresenter<NoughtsAndCrossesSeatState>(
  (prior, seat) => [
    ["Claimed", seat.claimed - prior.claimed],
    ["Squares", seat.claimed],
  ],
  "Squares",
  (seat) => seat.claimed,
);

/**
 * Bowls Darts: the points the visit scored (an end closes on it) and the
 * thrower's score after it; the session line is each side's score.
 */
const BOWLS_DARTS = seatPresenter<BowlsDartsSeatState>(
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
const LAWN_DARTS = seatPresenter<LawnDartsSeatState>(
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
const SNOOKER_DARTS = seatPresenter<SnookerDartsSeatState>(
  (prior, seat) => [
    ["Pots", seat.reds + seat.colours - prior.reds - prior.colours],
    ["Break", seat.score - prior.score],
  ],
  "Score",
  (seat) => seat.score,
);

/**
 * Battleship Darts: each visit's declared hits and the ships they sank; the
 * session line is each side's ships sunk.
 */
const BATTLESHIP_DARTS = seatPresenter<BattleshipDartsSeatState>(
  (prior, seat) => [
    ["Hits", seat.hits - prior.hits],
    ["Sunk", seat.sunk - prior.sunk],
  ],
  "Sunk",
  (seat) => seat.sunk,
);

/**
 * Neighbours: the targets each visit marked and the thrower's card after it;
 * the session line is each seat's targets marked of 23.
 */
const NEIGHBOURS = seatPresenter<NeighboursSeatState>(
  (prior, seat) => [
    ["Marked", targetsMarked(seat) - targetsMarked(prior)],
    ["Card", `${targetsMarked(seat)}/${NEIGHBOURS_TARGETS}`],
  ],
  "Targets",
  targetsMarked,
);

/**
 * Tennis Darts and Aces: the thrower's visit total (half-only in Tennis Darts) and its points won
 * after it; the session line is each side's sets.
 */
const TENNIS_DARTS = seatPresenter<TennisDartsSeatState>(
  (_prior, seat) => [
    ["Visit", seat.visitTotal ?? 0],
    ["Points", seat.pointsWon],
  ],
  "Sets",
  (seat) => seat.sets,
);

/**
 * Gotcha: `Bust` for an overshoot, `Kill` when the visit reset an opponent
 * (`Kill ×2` for two), else the points it booked; the total is the thrower's.
 */
const GOTCHA = totalRacePresenter<GotchaSeatState>((_turn, prior, seat) =>
  gotchaVisitResult(prior, seat),
);

/**
 * Overs, read off the play page: the target the visit faced, how it went
 * (`Set`, `Beat`, `Fail`) and the lives left after it; the session line is
 * each seat's lives.
 */
const OVERS = seatPresenter<OversSeatState>(
  (prior, seat) => [
    ["Target", prior.target ?? "—"],
    ["Result", oversResultLabel(seat.last)],
    ["Lives", seat.lives],
  ],
  "Lives",
  (seat) => seat.lives,
);

/**
 * A last-seat-standing game against one shared target, read off the play
 * page: the target the visit faced (`—` for the opening visit), how it went
 * and the seat's tally after it; the session line is each seat's tally.
 */
function sharedTargetPresenter<
  TSeat extends SeatState & { last: string | null },
>(
  resultLabel: (last: TSeat["last"]) => string,
  tallyLabel: string,
  tally: (seat: TSeat) => number,
): ReplayPresenter {
  return {
    turn({ turn, before, after }) {
      const seat = seatIn<TSeat>(after, turn.participantRef);
      const target =
        (before as { target: number | null } | null)?.target ?? null;
      return [
        valueCell("Target", target ?? "—"),
        valueCell("Result", resultLabel(seat.last)),
        valueCell(tallyLabel, tally(seat)),
      ];
    },
    session: (steps) => finalLine<TSeat>(steps, tallyLabel, tally),
  };
}

/** Knockout: `Set`, `Survived` or `Strike`, then the strikes after it. */
const KNOCKOUT = sharedTargetPresenter<KnockoutSeatState>(
  knockoutResultLabel,
  "Strikes",
  (seat) => seat.strikes,
);

/** High and Low: `Set`, `Beat` or `Miss`, then the lives left after it. */
const HIGH_AND_LOW = sharedTargetPresenter<HighAndLowSeatState>(
  highAndLowResultLabel,
  "Lives",
  (seat) => seat.lives,
);

/**
 * Indy 500: `Bust`, `Pit` for a cleared pit stop (`Pit +40` with points
 * after it), else the points it booked; the visit's figure is those points,
 * never the dart sum.
 */
const INDY_500 = totalRacePresenter<Indy500SeatState>(
  (_turn, prior, seat) => indy500VisitResult(prior, seat),
  (_turn, prior, seat) => seat.total - prior.total,
);

/**
 * Bull 500: the visit's figure is the points it booked, never the dart sum
 * (a bull stores 25 or 50). `Locked` when no bull was hit, `Bull` when one was
 * hit but no scoring dart followed, else `Scored`.
 */
const BULL_500 = totalRacePresenter<Bull500SeatState>(
  (turn, _prior, seat) => {
    if (seat.latestPoints > 0) return "Scored";
    return bull500Unlocked(turn.darts) ? "Bull" : "Locked";
  },
  (_turn, _prior, seat) => seat.latestPoints,
);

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
const FOLLOW_THE_LEADER: ReplayPresenter = {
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
const PRISONER: ReplayPresenter = {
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
  CRICKET,
  TACTICS,
  MICKEY_MOUSE,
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

/** No facts to fold: every dart exercise kind's per-turn headline and darts count read off `state` alone (`stepMetrics`'s `numberField` reads), never off `facts` -- only Switching's own "hits" key uses `facts`, and a turn cell never shows it (session() does, over the real facts). */
const NO_FACTS: EngineFacts = { stages: [], turns: [] };

/** Turns a `stepMetrics` key into the label its cell shows ("bestChain" -> "Best Chain"). */
function metricLabel(key: string): string {
  const spaced = key.replace(/([A-Z])/g, " $1");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * The metrics key that counts darts thrown, one entry per dart exercise
 * kind (named explicitly rather than derived from whether `"darts"`
 * happens to be a key of the kind's own spec, so a future kind
 * naming it something else besides `"darts"`/`"throws"` fails this
 * `Record`'s own exhaustiveness check at compile time instead of silently
 * reading `undefined`). Bull Up's own attempts are still one dart each,
 * hence `"throws"`.
 */
const DARTS_METRIC_KEY: Record<DartExerciseKind, string> = {
  "SWITCHING:STANDARD": "darts",
  "SWITCHING:CHAIN": "darts",
  DOUBLE_PATTERN: "darts",
  TARGET_SCORING: "darts",
  SCORE_THRESHOLD: "darts",
  BULLSEYE_CHECKOUT: "darts",
  BULL_UP: "throws",
  CHECKOUT_SEQUENCE: "darts",
  RANDOM_CHECKOUT: "darts",
  HIT_COUNT: "darts",
  SWITCHBLADE: "darts",
  DOUBLES_LOCK: "darts",
  HALVE_IT: "darts",
  DOUBLES_SNAKES_LADDERS: "darts",
  VISIT_PATH: "darts",
  DOUBLES_COUNTDOWN: "darts",
  MARKS_TO_CLOSE: "darts",
  BULL_RUN: "darts",
  CHECKOUT_PYRAMID: "darts",
  SETUP_FINISH: "darts",
  HALVING_DOUBLES: "darts",
  CHECKOUT_TIERS: "darts",
  JDC_CHALLENGE: "darts",
  CLOSE_SEQUENCE: "darts",
  EXACT_TOTAL: "darts",
  CRICKET_NUMBERS: "darts",
  DOUBLE_DOWN: "darts",
  RANDOM_TARGETS: "darts",
};

/** One dart exercise kind's `EngineFacts`, rebuilt from its own replayed turns -- real facts, unlike the per-turn cell's `NO_FACTS` shortcut, since the session line's "hits" (Switching) must be the true count. */
function stepFactsOf(steps: readonly ReplayStep[]): EngineFacts {
  return { stages: [], turns: steps.map((step) => step.turn) };
}

/**
 * One dart exercise kind's replay presenter (D372 decision 11),
 * shared across all nine kinds rather than written per kind: a turn cell
 * shows the running headline and darts thrown, both read straight off
 * `state` after that turn (`stepMetrics` over `NO_FACTS` -- correct because
 * neither field depends on `facts`); the session line shows every one of
 * `stepMetrics`' final metrics, `facts` rebuilt from the real replayed
 * turns so Switching's "hits" is the true count.
 */
function buildStepPresenter(kind: DartExerciseKind): ReplayPresenter {
  const spec = STEP_METRIC_SPECS[kind];
  const dartsKey = DARTS_METRIC_KEY[kind];
  return {
    turn({ after }) {
      const metrics = stepMetrics(kind, after, NO_FACTS);
      return [
        valueCell(metricLabel(spec.headline), metrics[spec.headline] ?? "—"),
        valueCell(metricLabel(dartsKey), metrics[dartsKey]),
      ];
    },
    session(steps) {
      const last = steps.at(-1);
      if (!last) return EMPTY_LINE;
      const metrics = stepMetrics(kind, last.after, stepFactsOf(steps));
      const participantId = last.turn.participantRef;
      return {
        entries: Object.keys(spec.metrics)
          .filter((key) => metrics[key] !== undefined)
          .map((key) => ({
            participantId,
            label: metricLabel(key),
            value: String(metrics[key]),
          })),
        curves: [],
      };
    },
  };
}

/**
 * Each dart exercise kind's replay presenter (D372 decision 11),
 * built once from `STEP_METRIC_SPECS` and `stepMetrics` rather than nine
 * hand-written copies.
 */
export const STEP_REPLAY_PRESENTERS: Record<DartExerciseKind, ReplayPresenter> =
  Object.fromEntries(
    (Object.keys(STEP_METRIC_SPECS) as DartExerciseKind[]).map((kind) => [
      kind,
      buildStepPresenter(kind),
    ]),
  ) as Record<DartExerciseKind, ReplayPresenter>;

/**
 * One non-game session's step presenter, resolved from the session's own
 * exercise type and ruleset version keys (`dartExerciseKindOf`) rather than
 * from a bare type key — a kind is composite wherever one exercise type
 * ships rulesets with different metrics. `null` for a session whose kind
 * this client does not know, which is a degrade (the replay renders without
 * a presenter line), never a throw: a legacy session stored under a key
 * this build has since retired must still open.
 */
export function stepReplayPresenter(session: {
  exerciseTypeKey: string;
  exerciseRulesetVersionKey: string | null;
}): ReplayPresenter | null {
  const kind = dartExerciseKindOf(session);
  return kind === null ? null : STEP_REPLAY_PRESENTERS[kind];
}
