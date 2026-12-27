import { foldFiveOhOneState } from "@modules/game/five-oh-one.engine.module";
import {
  matchFormatOf,
  matchPositionOf,
  raceLabel,
} from "@modules/game/match-format.module";
import {
  durationOf,
  foldOneTwentyOneState,
} from "@modules/game/one-twenty-one.engine.module";
import {
  CRICKET_OBJECTIVES,
  foldCricketState,
} from "@modules/game/cricket.engine.module";
import {
  TACTICS_OBJECTIVES,
  foldTacticsState,
} from "@modules/game/tactics.engine.module";
import {
  MICKEY_MOUSE_OBJECTIVES,
  foldMickeyMouseState,
} from "@modules/game/mickey-mouse.engine.module";
import { foldScoreTrainingState } from "@modules/game/score-training.engine.module";
import { foldSinglesTrainingState } from "@modules/game/singles-training.engine.module";
import { foldDoublesTrainingState } from "@modules/game/doubles-training.engine.module";
import { foldBobs27State } from "@modules/game/bobs27.engine.module";
import { foldTuodState } from "@modules/game/tuod.engine.module";
import {
  activeNumberOf,
  foldShanghaiState,
  roundCountOf,
  roundOf,
} from "@modules/game/shanghai.engine.module";
import {
  BASEBALL_INNINGS,
  foldBaseballState,
} from "@modules/game/baseball.engine.module";
import { foldFollowTheLeaderState } from "@modules/game/follow-the-leader.engine.module";
import { foldPrisonerState } from "@modules/game/prisoner.engine.module";
import { foldKillerState } from "@modules/game/killer.engine.module";
import { foldAceState } from "@modules/game/ace.engine.module";
import { inExtraRounds } from "@modules/game/visit-points-kernel.module";
import {
  fivesRulesOf,
  foldFivesState,
} from "@modules/game/fives.engine.module";
import {
  bull500RulesOf,
  foldBull500State,
} from "@modules/game/bull-500.engine.module";
import {
  gotchaRulesOf,
  foldGotchaState,
} from "@modules/game/gotcha.engine.module";
import { foldOversState } from "@modules/game/overs.engine.module";
import { foldKnockoutState } from "@modules/game/knockout.engine.module";
import { foldHighAndLowState } from "@modules/game/high-and-low.engine.module";
import { foldShootOutState } from "@modules/game/shoot-out.engine.module";
import { foldScramState } from "@modules/game/scram.engine.module";
import { foldSteeplechaseState } from "@modules/game/steeplechase.engine.module";
import { foldMulliganState } from "@modules/game/mulligan.engine.module";
import {
  closedCount,
  foldBingoDartsState,
} from "@modules/game/bingo-darts.engine.module";
import {
  closedBeds,
  foldShoveHapennyState,
} from "@modules/game/shove-hapenny.engine.module";
import { foldNoughtsAndCrossesState } from "@modules/game/noughts-and-crosses.engine.module";
import { foldBowlsDartsState } from "@modules/game/bowls-darts.engine.module";
import { foldLawnDartsState } from "@modules/game/lawn-darts.engine.module";
import {
  foldSnookerDartsState,
  snookerTableLabel,
} from "@modules/game/snooker-darts.engine.module";
import {
  battleshipFleetOf,
  shipsIn,
  foldBattleshipDartsState,
} from "@modules/game/battleship-darts.engine.module";
import {
  NEIGHBOURS_TARGETS,
  foldNeighboursState,
  targetsMarked,
} from "@modules/game/neighbours.engine.module";
import { foldTennisDartsState } from "@modules/game/tennis-darts.engine.module";
import { foldAcesState } from "@modules/game/aces.engine.module";
import { foldBlackjackDartsState } from "@modules/game/blackjack-darts.engine.module";
import { foldPokerDartsState } from "@modules/game/poker-darts.engine.module";
import { foldEnglishCricketState } from "@modules/game/english-cricket.engine.module";
import { foldHareAndHoundsState } from "@modules/game/hare-and-hounds.engine.module";
import { foldFootballDartsState } from "@modules/game/football-darts.engine.module";
import { foldWarfareState } from "@modules/game/warfare.engine.module";
import { foldGoldHuntState } from "@modules/game/gold-hunt.engine.module";
import { foldGolfDartsState } from "@modules/game/golf-darts.engine.module";
import {
  BOWLING_DARTS_FRAMES,
  foldBowlingDartsState,
} from "@modules/game/bowling-darts.engine.module";
import { foldDolfState } from "@modules/game/dolf.engine.module";
import {
  castleRulesOf,
  foldCastleState,
} from "@modules/game/castle.engine.module";
import {
  indy500RulesOf,
  foldIndy500State,
} from "@modules/game/indy-500.engine.module";
import {
  foldAroundTheClockState,
  rulesOf,
} from "@modules/game/around-the-clock.engine.module";
import {
  doublesPath,
  numbersPath,
  boardTargetLabel,
} from "@modules/game/board-progression.module";
import { budgetedRound } from "@modules/game/session-context.module";
import {
  clockProgressParts,
  clockTitle,
} from "@lib/game/around-the-clock-labels";
import { joinSubtitle, orderModeSentenceLabel } from "@lib/game/play-subtitle";
import type {
  ClockTarget,
  EngineFacts,
  FiveOhOneSideState,
  MultiSeatState,
  SeatState,
  SessionProgress,
} from "@modules/types";
import type {
  AroundTheClockEngineConfig,
  Bobs27Snapshot,
  DoublesTrainingSnapshot,
  FiveOhOneAnySnapshot,
  FollowTheLeaderEngineConfig,
  AceEngineConfig,
  FivesEngineConfig,
  Bull500EngineConfig,
  CastleEngineConfig,
  EnglishCricketEngineConfig,
  HareAndHoundsEngineConfig,
  FootballDartsEngineConfig,
  WarfareEngineConfig,
  GoldHuntEngineConfig,
  GolfDartsEngineConfig,
  BowlingDartsSnapshot,
  DolfEngineConfig,
  GotchaEngineConfig,
  OversEngineConfig,
  KnockoutEngineConfig,
  HighAndLowEngineConfig,
  ShootOutEngineConfig,
  ScramEngineConfig,
  NoughtsAndCrossesEngineConfig,
  BowlsDartsEngineConfig,
  LawnDartsEngineConfig,
  SnookerDartsEngineConfig,
  TennisDartsEngineConfig,
  AcesSnapshot,
  BlackjackDartsEngineConfig,
  PokerDartsSnapshot,
  Indy500EngineConfig,
  KillerSnapshot,
  PrisonerEngineConfig,
  ScoreTrainingSnapshot,
  Seated,
  SeatFact,
  TuodSnapshot,
} from "@lib/types";

type Summarizer = (config: never, facts: EngineFacts) => SessionProgress;

/** A fact log with nothing recorded — the server's view of a session it has not replayed. */
export const EMPTY_FACTS: EngineFacts = { stages: [], turns: [] };

function activeOf<TSeat extends SeatState>(
  state: MultiSeatState<TSeat>,
): TSeat | undefined {
  return state.seats.find(
    (seat) => seat.participantRef === state.activeParticipantRef,
  );
}

/** The label of the target at `index` on `path`; null past the path's end. */
function labelAt(
  path: readonly ClockTarget[],
  index: number | undefined,
): string | null {
  const target = index === undefined ? undefined : path[index];
  return target ? boardTargetLabel(target) : null;
}

function big(
  value: string | number | null | undefined,
  label: string,
): SessionProgress["big"] {
  return value === null || value === undefined
    ? null
    : { value: String(value), label };
}

/**
 * A seat game's summary: the seat count (`Solo` for one), a line read off the
 * folded state and the thrower's seat, and one count off the thrower's seat.
 */
function seatedProgress<
  TConfig extends Seated<object>,
  TSeat extends SeatState,
>(
  fold: (facts: EngineFacts, config: TConfig) => MultiSeatState<TSeat>,
  line: (seat: TSeat | undefined, config: TConfig) => string,
  count: (seat: TSeat) => number | undefined,
  label: string,
) {
  return (config: TConfig, facts: EngineFacts): SessionProgress => {
    const seat = activeOf(fold(facts, config));
    const seats = config.seats.length;
    return {
      detail: joinSubtitle([
        seats === 1 ? "Solo" : `${seats} players`,
        line(seat, config),
      ]),
      big: big(seat && count(seat), label),
    };
  };
}

/** The owning player's seat: the first PLAYER seat, else the first seat. */
function ownSeatOf(seats: readonly SeatFact[]): SeatFact {
  return seats.find((seat) => seat.participantTypeKey === "PLAYER") ?? seats[0];
}

function fiveOhOne(
  config: Seated<FiveOhOneAnySnapshot>,
  facts: EngineFacts,
): SessionProgress {
  const state = foldFiveOhOneState(facts, config);
  const minutes = "durationValue" in config ? config.durationValue : null;
  const format = matchFormatOf(config);
  const position = matchPositionOf(facts.stages);
  const own = ownSeatOf(config.seats);
  const opponents = config.seats.filter((seat) => seat.sideKey !== own.sideKey);
  const tallyOf = (pick: (side: FiveOhOneSideState) => number) => {
    const mine = pick(
      state.sides.find((side) => side.sideKey === own.sideKey)!,
    );
    const best = Math.max(
      0,
      ...state.sides.filter((side) => side.sideKey !== own.sideKey).map(pick),
    );
    return `${mine}–${best}`;
  };
  return {
    detail: joinSubtitle([
      opponents.length > 0
        ? `vs ${opponents.map((seat) => seat.displayName).join(" & ")}`
        : "",
      position.set === null ? "" : `Set ${position.set}`,
      `Leg ${position.leg}`,
      minutes === null
        ? raceLabel(format.sets ?? format.legs) +
          (format.sets === null ? "" : " sets")
        : `${minutes} min`,
      state.sides.length > 1
        ? tallyOf((side) =>
            format.sets === null ? side.legsWon : side.setsWon,
          )
        : "",
    ]),
    big: big(
      state.seats.find((seat) => seat.participantRef === own.participantRef)
        ?.remainingScore,
      "TO GO",
    ),
  };
}

function oneTwentyOne(
  config: Parameters<typeof foldOneTwentyOneState>[1],
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldOneTwentyOneState(facts, config, false));
  return {
    detail: budgetedRound(
      durationOf(config),
      seat?.attemptsCompleted ?? 0,
      "Attempt",
    ),
    big: big(seat?.currentTarget, "TARGET"),
  };
}

function cricket(
  config: Parameters<typeof foldCricketState>[1],
  facts: EngineFacts,
): SessionProgress {
  return {
    detail: joinSubtitle([
      config.seats.length > 1 ? "1v1" : "Solo",
      `${CRICKET_OBJECTIVES.length} objectives`,
    ]),
    big: big(activeOf(foldCricketState(facts, config))?.dartsThrown, "DARTS"),
  };
}

function tactics(
  config: Parameters<typeof foldTacticsState>[1],
  facts: EngineFacts,
): SessionProgress {
  return {
    detail: joinSubtitle([
      config.seats.length > 1 ? "1v1" : "Solo",
      `${TACTICS_OBJECTIVES.length} objectives`,
    ]),
    big: big(activeOf(foldTacticsState(facts, config))?.dartsThrown, "DARTS"),
  };
}

function mickeyMouse(
  config: Parameters<typeof foldMickeyMouseState>[1],
  facts: EngineFacts,
): SessionProgress {
  return {
    detail: joinSubtitle([
      "Solo",
      `${MICKEY_MOUSE_OBJECTIVES.length} objectives`,
    ]),
    big: big(
      activeOf(foldMickeyMouseState(facts, config))?.dartsThrown,
      "DARTS",
    ),
  };
}

function baseball(
  config: Parameters<typeof foldBaseballState>[1],
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldBaseballState(facts, config));
  const inning = Math.min((seat?.targetIndex ?? 0) + 1, BASEBALL_INNINGS);
  return {
    detail: joinSubtitle([
      ...(seat?.games ? [`Game ${seat.games.completed + 1}`] : []),
      `Inning ${inning} of ${BASEBALL_INNINGS}`,
    ]),
    big: big(seat?.runs, "RUNS"),
  };
}

function killer(
  config: Seated<KillerSnapshot>,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldKillerState(facts, config));
  return {
    detail: joinSubtitle(["1v1", seat?.killer ? "Killer" : "Not Killer"]),
    big: big(seat?.lives, "LIVES"),
  };
}

function castle(
  config: CastleEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  return {
    detail: joinSubtitle([
      "1v1",
      `First to ${castleRulesOf(config).bricks} bricks`,
    ]),
    big: big(activeOf(foldCastleState(facts, config))?.bricks, "BRICKS"),
  };
}

function englishCricket(
  config: EnglishCricketEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldEnglishCricketState(facts, config);
  const batter = state.seats.find(
    (seat) => seat.participantRef === state.batterRef,
  );
  return {
    detail: joinSubtitle(["1v1", `Innings ${state.innings}`]),
    big: big(batter?.runs, "RUNS"),
  };
}

function hareAndHounds(
  config: HareAndHoundsEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldHareAndHoundsState(facts, config);
  const active = state.seats.find(
    (seat) => seat.participantRef === state.activeParticipantRef,
  );
  return {
    detail: joinSubtitle(["1v1", active?.role === "HOUND" ? "Hound" : "Hare"]),
    big: big(active?.number, "ON"),
  };
}

function footballDarts(
  config: FootballDartsEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldFootballDartsState(facts, config);
  const active = state.seats.find(
    (seat) => seat.participantRef === state.activeParticipantRef,
  );
  return {
    detail: joinSubtitle(["1v1", `First to ${config.goalsToWin}`]),
    big: big(active?.goals, "GOALS"),
  };
}

function warfare(
  config: WarfareEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldWarfareState(facts, config);
  const active = state.seats.find(
    (seat) => seat.participantRef === state.activeParticipantRef,
  );
  return {
    detail: joinSubtitle(["1v1", active?.army === "BOTTOM" ? "Bottom" : "Top"]),
    big: big(active?.alive.length, "SOLDIERS"),
  };
}

/** A row's detail line for a game of several seats: how many play, then the game's own `parts`. */
const playersDetail = (
  config: { seats: readonly unknown[] },
  ...parts: string[]
): string => joinSubtitle([`${config.seats.length} players`, ...parts]);

/** The active seat's round of a fixed-rounds race, or that it is being played off. */
function roundOrExtra(
  state: MultiSeatState<SeatState & { visits: number }> & { status: string },
  rounds: number,
): string {
  if (inExtraRounds(state, rounds)) return "Extra round";
  const visits = activeOf(state)?.visits ?? 0;
  return `Round ${Math.min(visits + 1, rounds)} of ${rounds}`;
}

function goldHunt(
  config: GoldHuntEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldGoldHuntState(facts, config);
  const seat = activeOf(state);
  return {
    detail: joinSubtitle(["1v1", roundOrExtra(state, config.rounds)]),
    big: big(seat?.gold, "GOLD"),
  };
}

function golfDarts(
  config: GolfDartsEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldGolfDartsState(facts, config));
  const hole =
    (seat?.visits ?? 0) >= config.holes
      ? "Playoff"
      : `Hole ${seat?.hole ?? 1} of ${config.holes}`;
  return {
    detail: joinSubtitle(["1v1", hole]),
    big: big(seat?.strokes, "STROKES"),
  };
}

function bowlingDarts(
  config: Seated<BowlingDartsSnapshot>,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldBowlingDartsState(facts, config));
  const frame = seat?.frame ?? 1;
  return {
    detail: joinSubtitle([
      "1v1",
      frame > BOWLING_DARTS_FRAMES
        ? "Tie-break"
        : `Frame ${frame} of ${BOWLING_DARTS_FRAMES}`,
    ]),
    big: big(seat?.total, "TOTAL"),
  };
}

function dolf(config: DolfEngineConfig, facts: EngineFacts): SessionProgress {
  const seat = activeOf(foldDolfState(facts, config));
  return {
    detail: joinSubtitle([
      "1v1",
      seat ? `Hole ${seat.hole} of ${seat.lastHole}` : "",
    ]),
    big: big(seat?.total, "TOTAL"),
  };
}

function fives(config: FivesEngineConfig, facts: EngineFacts): SessionProgress {
  return {
    detail: playersDetail(config, `First to ${fivesRulesOf(config).target}`),
    big: big(activeOf(foldFivesState(facts, config))?.total, "POINTS"),
  };
}

function ace(config: AceEngineConfig, facts: EngineFacts): SessionProgress {
  const state = foldAceState(facts, config);
  const seat = activeOf(state);
  return {
    detail: playersDetail(config, roundOrExtra(state, config.rounds)),
    big: big(seat?.total, "POINTS"),
  };
}

function shootOut(
  config: ShootOutEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldShootOutState(facts, config);
  return {
    detail: playersDetail(config, `${state.open.length} open`),
    big: big(activeOf(state)?.total, "POINTS"),
  };
}

function scram(config: ScramEngineConfig, facts: EngineFacts): SessionProgress {
  const state = foldScramState(facts, config);
  const scorer = state.seats.find((seat) => seat.role === "SCORER");
  return {
    detail: joinSubtitle([
      `Phase ${state.phase} of 2`,
      `${state.open.length} open`,
    ]),
    big: big(scorer?.total, "POINTS"),
  };
}

function noughtsAndCrosses(
  config: NoughtsAndCrossesEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldNoughtsAndCrossesState(facts, config);
  const seat = activeOf(state);
  return {
    detail: playersDetail(
      config,
      `${state.owners.filter((owner) => owner === null).length} open`,
    ),
    big: big(seat?.claimed, "SQUARES"),
  };
}

function bowlsDarts(
  config: BowlsDartsEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldBowlsDartsState(facts, config);
  const seat = activeOf(state);
  return {
    detail: playersDetail(config, `End ${state.end}`),
    big: big(seat?.score, "SCORE"),
  };
}

function lawnDarts(
  config: LawnDartsEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldLawnDartsState(facts, config);
  const seat = activeOf(state);
  return {
    detail: playersDetail(config, `Round ${state.round}`),
    big: big(seat?.score, "SCORE"),
  };
}

function snookerDarts(
  config: SnookerDartsEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldSnookerDartsState(facts, config);
  const seat = activeOf(state);
  return {
    detail: playersDetail(config, snookerTableLabel(state)),
    big: big(seat?.score, "SCORE"),
  };
}

function tennisDarts(
  config: TennisDartsEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldTennisDartsState(facts, config);
  const seat = activeOf(state);
  return {
    detail: playersDetail(config, `Set ${state.setNumber}`),
    big: big(seat?.games, "GAMES"),
  };
}

function aces(
  config: Seated<AcesSnapshot>,
  facts: EngineFacts,
): SessionProgress {
  const state = foldAcesState(facts, config);
  const seat = activeOf(state);
  return {
    detail: playersDetail(config, `Set ${state.setNumber}`),
    big: big(seat?.games, "GAMES"),
  };
}

function blackjackDarts(
  config: BlackjackDartsEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldBlackjackDartsState(facts, config);
  const seat = activeOf(state);
  const left = state.seats.filter((each) => !each.done).length;
  return {
    detail: playersDetail(
      config,
      state.rounds > 1 ? `Round ${state.round} of ${state.rounds}` : "",
      left > 0 ? `${left} to throw` : "",
    ),
    big: big(seat?.total, "TOTAL"),
  };
}

function pokerDarts(
  config: Seated<PokerDartsSnapshot>,
  facts: EngineFacts,
): SessionProgress {
  const state = foldPokerDartsState(facts, config);
  const seat = activeOf(state);
  return {
    detail: playersDetail(
      config,
      state.suddenDeath
        ? "Sudden death"
        : `Round ${Math.min(state.round, config.rounds)} of ${config.rounds}`,
    ),
    big: big(seat?.points, "POINTS"),
  };
}

function bull500(
  config: Bull500EngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldBull500State(facts, config));
  return {
    detail: joinSubtitle([
      "Solo",
      seat?.timed
        ? `Run ${seat.timed.run}`
        : `First to ${bull500RulesOf(config).target}`,
    ]),
    big: big(seat?.total, "POINTS"),
  };
}

function indy500(
  config: Indy500EngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const { target, pitInterval } = indy500RulesOf(config);
  return {
    detail: playersDetail(
      config,
      `Exactly ${target}, pit stop every ${pitInterval}`,
    ),
    big: big(activeOf(foldIndy500State(facts, config))?.total, "POINTS"),
  };
}

function gotcha(
  config: GotchaEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  return {
    detail: joinSubtitle([
      "1v1",
      `First to exactly ${gotchaRulesOf(config).target}`,
    ]),
    big: big(activeOf(foldGotchaState(facts, config))?.total, "POINTS"),
  };
}

function overs(config: OversEngineConfig, facts: EngineFacts): SessionProgress {
  const state = foldOversState(facts, config);
  const seat = activeOf(state);
  return {
    detail: joinSubtitle(["1v1", `Round ${state.round}`]),
    big: big(seat?.target ?? undefined, "TARGET"),
  };
}

const steeplechase = seatedProgress(
  foldSteeplechaseState,
  (seat) => (seat?.target === 25 ? "On the bull" : `On ${seat?.target ?? 20}`),
  (seat) => seat.cleared,
  "CLEARED",
);

const bingoDarts = seatedProgress(
  foldBingoDartsState,
  (seat) => (seat ? `${seat.card.length - closedCount(seat)} to close` : ""),
  closedCount,
  "CLOSED",
);

const shoveHapenny = seatedProgress(
  foldShoveHapennyState,
  (seat) =>
    seat ? `${seat.marks.length - closedBeds(seat)} beds to close` : "",
  closedBeds,
  "CLOSED",
);

const mulligan = seatedProgress(
  foldMulliganState,
  (seat, config) => {
    if (seat?.target === 25) return "On the bull";
    return seat?.target === null
      ? "On any open number"
      : `On ${seat?.target ?? config.numbers[0]}`;
  },
  (seat) => seat.closed,
  "CLOSED",
);

const battleshipDarts = seatedProgress(
  foldBattleshipDartsState,
  (_seat, config) => `First to sink ${shipsIn(battleshipFleetOf(config))}`,
  (seat) => seat.sunk,
  "SUNK",
);

/** A last-seat-standing game's progress: the round, seats still in, and the shared target. */
function lastStandingProgress(state: {
  round: number;
  target: number | null;
  seats: { out: boolean }[];
}): SessionProgress {
  const left = state.seats.filter((seat) => !seat.out).length;
  return {
    detail: joinSubtitle([`Round ${state.round}`, `${left} left`]),
    big: big(state.target ?? undefined, "TARGET"),
  };
}

function knockout(
  config: KnockoutEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  return lastStandingProgress(foldKnockoutState(facts, config));
}

function highAndLow(
  config: HighAndLowEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  return lastStandingProgress(foldHighAndLowState(facts, config));
}

function followTheLeader(
  config: FollowTheLeaderEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldFollowTheLeaderState(facts, config));
  return {
    detail: joinSubtitle(["1v1", "Follow the Leader"]),
    big: big(seat?.lives, "LIVES"),
  };
}

function prisoner(
  config: PrisonerEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldPrisonerState(facts, config));
  return {
    detail: joinSubtitle(["1v1", "Prisoner"]),
    big: big(seat?.held, "DARTS"),
  };
}

function scoreTraining(
  config: Seated<ScoreTrainingSnapshot>,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldScoreTrainingState(facts, config, false));
  return {
    detail: budgetedRound(config, seat?.turnCount ?? 0),
    big: big(seat?.totalScore, "POINTS"),
  };
}

function singles(
  config: Parameters<typeof foldSinglesTrainingState>[1],
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldSinglesTrainingState(facts, config));
  return {
    detail: orderModeSentenceLabel(config.orderMode),
    big: big(
      labelAt(numbersPath(config.targetOrder), seat?.targetIndex),
      "TARGET",
    ),
  };
}

function doublesTraining(
  config: Seated<DoublesTrainingSnapshot>,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldDoublesTrainingState(facts, config));
  return {
    detail: orderModeSentenceLabel(config.orderMode),
    big: big(
      labelAt(doublesPath(config.targetOrder), seat?.targetIndex),
      "TARGET",
    ),
  };
}

function bobs27(
  config: Seated<Bobs27Snapshot>,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldBobs27State(facts, config));
  const doubles = doublesPath().length;
  const double = Math.min((seat?.targetIndex ?? 0) + 1, doubles);
  return {
    detail: `Double ${double} of ${doubles}`,
    big: big(seat?.score, "POINTS"),
  };
}

function tuod(
  config: Seated<TuodSnapshot>,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldTuodState(facts, config, false));
  return {
    detail: budgetedRound(config, seat?.attempts ?? 0, "Attempt"),
    big: big(seat?.currentTarget, "TARGET"),
  };
}

function shanghai(
  config: Parameters<typeof foldShanghaiState>[1],
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldShanghaiState(facts, config));
  if (!seat) return { detail: "", big: null };
  return {
    detail: joinSubtitle([
      ...(seat.runs ? [`Run ${seat.runs.completed + 1}`] : []),
      `Round ${Math.min(roundOf(seat), roundCountOf(seat))} of ${roundCountOf(seat)}`,
    ]),
    big: big(activeNumberOf(seat), "TARGET"),
  };
}

function aroundTheClock(
  config: AroundTheClockEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldAroundTheClockState(facts, config, false));
  const { path } = rulesOf(config);
  const isVariant = "variant" in config && config.variant !== "CLOCK";
  return {
    detail: joinSubtitle([
      ...(isVariant ? [clockTitle(config)] : []),
      ...clockProgressParts(config, seat),
      ...(seat?.lives === undefined ? [] : [`${seat.lives} lives`]),
    ]),
    big: big(labelAt(path, seat?.targetIndex), "TARGET"),
  };
}

const neighbours = seatedProgress(
  foldNeighboursState,
  () => `${NEIGHBOURS_TARGETS} targets`,
  targetsMarked,
  "MARKED",
);

const SUMMARIZERS: Readonly<Record<string, Summarizer>> = {
  "501_V1": fiveOhOne,
  "501_V2": fiveOhOne,
  "501_V3": fiveOhOne,
  "121_V1": oneTwentyOne,
  "121_V2": oneTwentyOne,
  "121_V3": oneTwentyOne,
  CRICKET_V1: cricket,
  CRICKET_V2: cricket,
  CRICKET_V3: cricket,
  TACTICS_V1: tactics,
  TACTICS_V2: tactics,
  TACTICS_V3: tactics,
  MICKEY_MOUSE_V1: mickeyMouse,
  BASEBALL_V1: baseball,
  BASEBALL_V2: baseball,
  KILLER_V1: killer,
  FIVES_V1: fives,
  FIVES_V2: fives,
  ACE_V1: ace,
  ACE_V2: ace,
  BULL_500_V1: bull500,
  BULL_500_V2: bull500,
  BULL_500_V3: bull500,
  GOTCHA_V1: gotcha,
  GOTCHA_V2: gotcha,
  OVERS_V1: overs,
  OVERS_V2: overs,
  KNOCKOUT_V1: knockout,
  KNOCKOUT_V2: knockout,
  HIGH_AND_LOW_V1: highAndLow,
  HIGH_AND_LOW_V2: highAndLow,
  SHOOT_OUT_V1: shootOut,
  SHOOT_OUT_V2: shootOut,
  SCRAM_V1: scram,
  SCRAM_V2: scram,
  STEEPLECHASE_V1: steeplechase,
  STEEPLECHASE_V2: steeplechase,
  MULLIGAN_V1: mulligan,
  MULLIGAN_V2: mulligan,
  BINGO_DARTS_V1: bingoDarts,
  BINGO_DARTS_V2: bingoDarts,
  SHOVE_HAPENNY_V1: shoveHapenny,
  SHOVE_HAPENNY_V2: shoveHapenny,
  NOUGHTS_AND_CROSSES_V1: noughtsAndCrosses,
  NOUGHTS_AND_CROSSES_V2: noughtsAndCrosses,
  BOWLS_DARTS_V1: bowlsDarts,
  BOWLS_DARTS_V2: bowlsDarts,
  LAWN_DARTS_V1: lawnDarts,
  LAWN_DARTS_V2: lawnDarts,
  SNOOKER_DARTS_V1: snookerDarts,
  SNOOKER_DARTS_V2: snookerDarts,
  BATTLESHIP_DARTS_V1: battleshipDarts,
  BATTLESHIP_DARTS_V2: battleshipDarts,
  NEIGHBOURS_V1: neighbours,
  NEIGHBOURS_V2: neighbours,
  TENNIS_DARTS_V1: tennisDarts,
  TENNIS_DARTS_V2: tennisDarts,
  ACES_V1: aces,
  BLACKJACK_DARTS_V1: blackjackDarts,
  BLACKJACK_DARTS_V2: blackjackDarts,
  POKER_DARTS_V1: pokerDarts,
  INDY_500_V1: indy500,
  INDY_500_V2: indy500,
  CASTLE_V1: castle,
  CASTLE_V2: castle,
  ENGLISH_CRICKET_V1: englishCricket,
  ENGLISH_CRICKET_V2: englishCricket,
  HARE_AND_HOUNDS_V1: hareAndHounds,
  HARE_AND_HOUNDS_V2: hareAndHounds,
  FOOTBALL_DARTS_V1: footballDarts,
  FOOTBALL_DARTS_V2: footballDarts,
  WARFARE_V1: warfare,
  WARFARE_V2: warfare,
  GOLD_HUNT_V1: goldHunt,
  GOLD_HUNT_V2: goldHunt,
  GOLF_DARTS_V1: golfDarts,
  GOLF_DARTS_V2: golfDarts,
  BOWLING_DARTS_V1: bowlingDarts,
  DOLF_V1: dolf,
  DOLF_V2: dolf,
  FOLLOW_THE_LEADER_V1: followTheLeader,
  FOLLOW_THE_LEADER_V2: followTheLeader,
  PRISONER_V1: prisoner,
  PRISONER_V2: prisoner,
  SCORE_TRAINING_V1: scoreTraining,
  SCORE_TRAINING_V2: scoreTraining,
  SINGLES_V1: singles,
  SINGLES_V2: singles,
  SINGLES_V3: singles,
  SINGLES_V4: singles,
  SINGLES_V5: singles,
  DOUBLES_TRAINING_V1: doublesTraining,
  DOUBLES_TRAINING_V2: doublesTraining,
  DOUBLES_TRAINING_V3: doublesTraining,
  BOBS27_V1: bobs27,
  BOBS27_V2: bobs27,
  BOBS27_V3: bobs27,
  TUOD_V1: tuod,
  SHANGHAI_V1: shanghai,
  SHANGHAI_V2: shanghai,
  SHANGHAI_V3: shanghai,
  SHANGHAI_V4: shanghai,
  AROUND_THE_CLOCK_V1: aroundTheClock,
  AROUND_THE_CLOCK_V2: aroundTheClock,
  AROUND_THE_CLOCK_V3: aroundTheClock,
  AROUND_THE_CLOCK_V5: aroundTheClock,
};

function isSeatedConfig(config: unknown): config is { seats: SeatFact[] } {
  if (typeof config !== "object" || config === null) return false;
  const { seats } = config as { seats?: unknown };
  return Array.isArray(seats) && seats.length > 0;
}

/**
 * Folds a session's facts into its active-session card progress (`detail`
 * plus an optional headline value). Pure and isomorphic: the server passes
 * `EMPTY_FACTS`, the client its live turns. Returns null for a ruleset with
 * no summarizer, a missing or seatless config, or any fold that throws.
 */
export function summarizeProgress(
  rulesetVersionKey: string,
  config: unknown,
  facts: EngineFacts,
): SessionProgress | null {
  const summarize = Object.hasOwn(SUMMARIZERS, rulesetVersionKey)
    ? SUMMARIZERS[rulesetVersionKey]
    : undefined;
  if (!summarize || !isSeatedConfig(config)) return null;
  try {
    return summarize(config as never, facts);
  } catch {
    return null;
  }
}
