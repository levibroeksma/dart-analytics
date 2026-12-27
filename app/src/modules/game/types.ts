import type { BoardHit, SeatFact } from "@lib/types";

/**
 * One seat's Score Training progress, folded from the fact log — never
 * accumulated. `turnCount` is how many visits it has closed; `totalScore` is
 * its result in game points (the variant's scoring, not the board's),
 * including a still-open visit's darts so far (#168) — it does not wait for a
 * visit to close.
 */
export type ScoreTrainingSeatState = SeatState & {
  turnCount: number;
  totalScore: number;
};

/** One seat's progress in game points, which a variant may count differently from the board. */
export type ScoreTrainingSeatPoints = {
  visits: number;
  result: number;
  lastVisitPoints: number | null;
};

/**
 * Score Training session state, derived on every `state()` call. Score
 * -compare, highest total wins: both seats always play out their own full
 * ROUNDS duration budget (1v1 offers ROUNDS only — see
 * `score-training-setup.data.ts`). The MINUTES countdown lives in
 * `game.store.ts`, not the engine, so `timerExpired` reports a flag the
 * caller sets through `ScoreTrainingEngine.expireTimer()` — never by writing
 * to this object, which is a copy. That keeps the contract's zero-argument
 * `isComplete()` intact without handing out live state.
 */
export type ScoreTrainingState = MultiSeatState<ScoreTrainingSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  timerExpired: boolean;
};

export type ScoreInputBufferOptions = {
  maxLength?: number;
};

/** Minimal click-like shape for activation guard (`detail` from MouseEvent). */
export type ScoreInputActivationEvent = {
  detail?: number;
};

export type Bobs27SeatState = SeatState & {
  targetIndex: number;
  score: number;
  dartsThisVisit: boolean[];
  status: "IN_PROGRESS" | "WON" | "LOST";
};

/** Bob's 27's Track extras: the open visit's per-dart hits, in throw order. */
export type Bobs27TrackExt = { hits: boolean[] };

export type Bobs27State = MultiSeatState<Bobs27SeatState> & {
  status: "IN_PROGRESS" | "WON" | "LOST" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  /** Set once a timed run's clock has run out; absent otherwise. */
  timerExpired?: boolean;
};

/**
 * One seat's marks-to-close progress, indexed by the game's objective order.
 * `closedAtDart[i]` is the seat's dart count when objective i took its third
 * mark, null while open. `objectiveHits[i]` counts every dart that hit
 * objective i, including after it closed; `trebleHits` counts 3-mark hits.
 * `dartsThisVisit` is how many darts the open visit holds, 0 between visits.
 */
export type MarksSeatState = SeatState & {
  marks: readonly number[];
  closedAtDart: readonly (number | null)[];
  objectiveHits: readonly number[];
  trebleHits: number;
  dartsThrown: number;
  dartsThisVisit: number;
  status: "IN_PROGRESS" | "COMPLETE";
  /** The finished runs of a timed seat; absent on every untimed one. */
  runs?: MarksRuns;
};

/** One closed-out run of a timed marks game: its darts and the dart each objective closed on. */
export type MarksRun = {
  darts: number;
  closedAtDart: readonly (number | null)[];
};

/**
 * What a timed marks seat carries over from its finished runs. The seat's own
 * fields always describe the run in hand; `objectiveHits` and `trebleHits`
 * here sum the finished runs.
 */
export type MarksRuns = {
  finished: readonly MarksRun[];
  objectiveHits: readonly number[];
  trebleHits: number;
};

/** A marks seat's totals over the whole session: finished runs plus the run in hand. */
export type MarksTotals = {
  darts: number;
  marks: number;
  trebles: number;
  marksPerObjective: number[];
  objectiveHits: number[];
};

/** A timed marks game's clock: whether it has run out. */
export type MarksClock = { expired: boolean };

/** The objective one dart marks and by how much; null marks nothing. */
export type MarksHit = { objectiveIndex: number; marks: number } | null;

/**
 * What one dart added to a marks seat: the updated bookkeeping fields and the
 * marks beyond the third (`spare`) that a scoring variant may turn into points.
 */
export type MarksTally = {
  fields: Pick<
    MarksSeatState,
    "marks" | "closedAtDart" | "objectiveHits" | "trebleHits" | "dartsThrown"
  >;
  spare: number;
};

/** A marks seat that also carries points scored on spare marks. */
export type MarksDuelSeat = MarksSeatState & { points: number };

/**
 * A marks game's rules for the marks kernel: the starting seat, the hit one
 * dart makes given the thrower and its opponent before it (null when playing
 * alone), and each objective's point value (null when it never scores).
 */
export type MarksRules<TSeat extends MarksDuelSeat> = {
  initialSeat: (seat: SeatFact) => TSeat;
  hitOf: (
    seat: TSeat,
    opponent: TSeat | null,
    observation: DartObservation,
  ) => MarksHit;
  valueOf: (objectiveIndex: number) => number | null;
  /** A second mark the same dart earns on another objective. */
  dipOf?: (seat: TSeat, observation: DartObservation) => MarksHit;
};

/** The two seats after a duel fold, and the winner once one exists. */
export type MarksDuelFold<TSeat extends MarksDuelSeat> = {
  seats: TSeat[];
  winnerParticipantRef: string | null;
};

/** One seat's Cricket progress, indexed by `CRICKET_OBJECTIVES` order. */
export type CricketSeatState = MarksSeatState & { points: number };

/** A marks game's state after the seat fold: status and, in a duel, the winner. */
export type MarksGameState<TSeat extends MarksDuelSeat> =
  MultiSeatState<TSeat> & {
    status: "IN_PROGRESS" | "COMPLETE";
    winnerParticipantRef: string | null;
    /** Set on a timed game only: whether its clock has run out. */
    timerExpired?: boolean;
  };

/** A Tactics objective: a number 15–20, the bull, or a Doubles / Triples category. */
export type TacticsObjective = number | "DOUBLES" | "TRIPLES";

/** One seat's Tactics progress, indexed by `TACTICS_OBJECTIVES` order. */
export type TacticsSeatState = MarksSeatState & { points: number };

/** A Mickey Mouse objective: a number 12–20, the bull, or a Doubles / Triples category. */
export type MickeyMouseObjective = number | "DOUBLES" | "TRIPLES";

/** One seat's Mickey Mouse progress, indexed by `MICKEY_MOUSE_OBJECTIVES` order. */
export type MickeyMouseSeatState = MarksDuelSeat;

/** A Mickey Mouse game's state after the seat fold. */
export type MickeyMouseState = MarksGameState<MickeyMouseSeatState>;

export type CricketState = MarksGameState<CricketSeatState>;

export type TacticsState = MultiSeatState<TacticsSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winnerParticipantRef: string | null;
};

export type SinglesTrainingSeatState = SeatState & {
  targetIndex: number;
  totalPoints: number;
  dartsThisVisit: number;
  hitsThisVisit: number;
  /** A timed run's finished runs; absent when untimed, where the seat is its one run. */
  runs?: RunTally;
  status: "IN_PROGRESS" | "COMPLETE" | "LOST";
};

export type SinglesTrainingState = MultiSeatState<SinglesTrainingSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE" | "LOST";
  winningSideKey: string | null;
  /** Whether a timed run's clock has run out; absent when untimed. */
  timerExpired?: boolean;
};

/**
 * The runs a timed step has behind it: `ended` counts every run that is over,
 * `completed` those that reached the path's end rather than failing a visit,
 * and `best` is their highest score.
 */
type RunTally = { ended: number; completed: number; best: number };

/**
 * `dartsThisVisit` is the raw zone each of this visit's darts hit on the
 * round's own number, or `null` for a miss/off-target dart — not a
 * pre-computed single/double/treble flag, so a Shanghai is derived from it
 * on the visit's 3rd dart rather than tracked as it happens.
 */
export type ShanghaiSeatState = SeatState & {
  targetIndex: number;
  totalScore: number;
  dartsThisVisit: (DartZoneKey | null)[];
  status: "IN_PROGRESS" | "SHANGHAI" | "COMPLETE";
  rangeStart: number;
  rangeEnd: number;
  instantWin: boolean;
  /** A timed game's finished runs, and the sum of their scores; absent when untimed. */
  runs?: RunTally;
  banked?: number;
};

export type ShanghaiState = MultiSeatState<ShanghaiSeatState> & {
  status: "IN_PROGRESS" | "SHANGHAI" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  /** Set once a timed game's clock has ended. */
  timerExpired?: boolean;
};

/** Shanghai's Track extras: the open visit's hit zones (`null` per miss) and whether the seat hit a Shanghai. */
export type ShanghaiTrackExt = {
  zones: (DartZoneKey | null)[];
  shanghai: boolean;
  rangeStart: number;
  rangeEnd: number;
  instantWin: boolean;
  runs: RunTally | null;
  banked: number;
};

/**
 * One seat's Baseball Darts progress: `targetIndex` is the inning (0–8),
 * `runs` the current game's total, `runsPerInning` one entry per inning,
 * summed over every game of a timed session.
 */
export type BaseballSeatState = SeatState & {
  targetIndex: number;
  runs: number;
  runsPerInning: number[];
  dartsThisVisit: number;
  hitsThisVisit: number;
  status: "IN_PROGRESS" | "COMPLETE";
  /** A timed session's finished games; absent for nine innings. */
  games?: RunTally;
};

export type BaseballState = MultiSeatState<BaseballSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  /** Present in a timed session only: whether its clock has ended. */
  timerExpired?: boolean;
};

/** Baseball Darts' Track extras: runs per inning, one round per target, and a timed session's finished games. */
export type BaseballTrackExt = RoundTallyExt & RunsTrackExt;

export type DoublesVisitOutcome = {
  targetIndex: number;
  hit: boolean;
  hitDartNumber: 1 | 2 | 3 | null;
};

/** Doubles Training's Track extras: the visit outcome log. */
export type DoublesTrackExt = { outcomes: DoublesVisitOutcome[] };

export type DoublesTrainingSeatState = SeatState & {
  targetIndex: number;
  dartsThisVisit: number;
  outcomes: DoublesVisitOutcome[];
  /** `LOST` is Challenge's game over: a blank visit at the first target. */
  status: "IN_PROGRESS" | "COMPLETE" | "LOST";
};

export type DoublesTrainingState = MultiSeatState<DoublesTrainingSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  /** Present on a timed session only: whether its time is up. */
  timerExpired?: boolean;
};

/** One completed pass over the 21 targets of a timed session: `darts` thrown and `hits`, the doubles hit. */
export type DoublesRun = { darts: number; hits: number };

/** How many darts of one visit a reported checkout used, or threw at a double. */
export type DartCount = 1 | 2 | 3;

/**
 * The answers a player may give for one checkout: how many darts the visit
 * took, and how many of them were thrown at a double.
 */
export type CheckoutDartOptions = {
  toFinish: DartCount[];
  atDouble: DartCount[];
};

/**
 * One 501 visit as the player reports it. 501 is a quick-score game, so the
 * input is a visit total rather than three darts. `finishedOnDouble` is the
 * only field that can win a leg: it says the dart that took the score to
 * exactly zero landed in a double. `dartsUsed` and `dartsAtDouble` describe
 * that winning visit's shape; they are validated against the checkout chart
 * and never persisted, because a turn under quick score carries no dart rows.
 */
export type FiveOhOneVisitInput = {
  scoreAttempted: number;
  finishedOnDouble?: boolean;
  dartsUsed?: DartCount;
  dartsAtDouble?: DartCount;
};

/** 501 accepts a visit total under QUICK_SCORE, one dart under VISUAL_BOARD. */
export type FiveOhOneInput = FiveOhOneVisitInput | DartObservation;

/**
 * What one visit did to the leg it was thrown in. `scored` is what the turn
 * records — 0 for a bust, so the attempted value is never persisted as a turn
 * total and a bust can never move the remaining score.
 */
export type FiveOhOneVisitOutcome = {
  isBust: boolean;
  scored: number;
  wonLeg: boolean;
  remainingAfter: number;
};

/** The minimum any seat-aware game state says about one seat. */
export type SeatState = {
  participantRef: string;
  sideKey: string;
};

/**
 * The base every seat-aware `TState` extends, so one generic scoreboard can
 * render any game without knowing its ruleset. Generic in the seat type so a
 * ruleset can add its own per-seat fields without an intersection of two
 * array types.
 */
export type MultiSeatState<TSeat extends SeatState = SeatState> = {
  activeParticipantRef: string;
  seats: readonly TSeat[];
};

/**
 * One dart's fold step: the seat state immediately before and after
 * `observation`, alongside the observation itself. `steps[i].after` is
 * always structurally equal to `steps[i + 1].before` — the walk never skips
 * or rewrites a state between two consecutive darts.
 */
export type SeatFoldStep<TSeat> = {
  before: TSeat;
  observation: DartObservation;
  after: TSeat;
};

/** One seat's score in the leg being played. */
export type FiveOhOneSeatState = SeatState & {
  remainingScore: number;
  /** Set while the seat still has to open the leg under double or master in. */
  isClosed?: true;
};

/**
 * One side's score: `legsWon` counts legs in the current set (the whole match
 * without sets), `setsWon` counts sets in the match. A match without sets is
 * one implicit set, so its winner reads `setsWon: 1`; consumers read `legsWon`
 * there. What wins a leg, a set and the match is the SIDE.
 */
export type FiveOhOneSideState = {
  sideKey: string;
  legsWon: number;
  setsWon: number;
};

/**
 * 501 session state, split into the three scopes it actually has: a
 * `remainingScore` per SEAT, `legsWon` per SIDE, and `status` per SESSION.
 * Every field is a fold over the fact log, never an accumulated value — a
 * bust turn stores `totalScore: 0`, so replaying the log reproduces every
 * leg exactly. A solo session is one seat and one side, with no branch
 * anywhere in the engine.
 */
export type FiveOhOneState = MultiSeatState<FiveOhOneSeatState> & {
  status: "IN_PROGRESS" | "WON";
  winningSideKey: string | null;
  sides: readonly FiveOhOneSideState[];
  sets: readonly SetFold[];
  decidingSet: boolean;
  suddenDeath: boolean;
};

export type LegResult = {
  sideKey: string;
  participantRef: string;
  darts: number;
};

/**
 * One 121 visit as the player reports it — a visit total plus whether the
 * finishing dart landed in a double, exactly like `FiveOhOneVisitInput`.
 */
export type OneTwentyOneVisitInput = {
  scoreAttempted: number;
  finishedOnDouble?: boolean;
  dartsUsed?: DartCount;
  dartsAtDouble?: DartCount;
};

/** 121 accepts a visit total under QUICK_SCORE, one dart under VISUAL_BOARD. */
export type OneTwentyOneInput = OneTwentyOneVisitInput | DartObservation;

/**
 * What one visit did to the attempt it was thrown in. `scored` is what the
 * turn records — 0 for a bust, so the attempted value is never persisted as a
 * turn total and a bust can never move `remainingInAttempt`.
 */
export type OneTwentyOneVisitOutcome = {
  isBust: boolean;
  scored: number;
  checkedOut: boolean;
  remainingAfter: number;
};

/**
 * 121 session state. `currentTarget` is the ladder position (121..170).
 * `remainingInAttempt` is the live countdown within the open attempt — reset
 * to `currentTarget` whenever a new attempt starts, exactly like
 * `FiveOhOneState.remainingScore` resets to `startingScore` per leg.
 * `visitsThisAttempt` counts visits used in the open attempt (0..2 while
 * in progress — it resets the instant the budget's last resolves). All are folds
 * over the fact log, never accumulated fields. `attemptsCompleted` counts
 * attempts that have fully resolved — checkout climb, checkout at the cap,
 * or a spent budget — never a mid-attempt reduction or bust. Drives `ROUNDS`/`MINUTES` completion in `121_V2`; always 0-and-climbing
 * under `121_V1` too, simply unread there. `floorTarget` is the target a fail
 * never drops below: 121, or the safehouse. `highestTarget` is the highest
 * target the seat has played; it differs from `currentTarget` only after a
 * hard or extreme fail.
 */
export type OneTwentyOneSeatState = SeatState & {
  currentTarget: number;
  remainingInAttempt: number;
  visitsThisAttempt: number;
  status: "IN_PROGRESS" | "WON";
  attemptsCompleted: number;
  floorTarget: number;
  highestTarget: number;
};

export type OneTwentyOneState = MultiSeatState<OneTwentyOneSeatState> & {
  status: "IN_PROGRESS" | "WON";
  winningSideKey: string | null;
  timerExpired: boolean;
};

/**
 * Around the Clock's resolved per-session rules. V1 resolves to the fixed
 * 1..20 path, any segment, Easy, untimed. `hitsRequired` 0 = Easy
 * (mid-visit advance); 1..3 = hits a closed visit needs to move up.
 * `segmentRule` BED takes exactly the bed the target names, either bull ring
 * on BULL; EXACT takes only the inner bull on BULL. `gameOver` ends a seat on
 * a failed visit. `race` ends the match at the first seat to finish.
 * `sharedClock` ends a timed match on a full round, most targets cleared
 * wins. `hitsPerTarget` holds the hits each path index needs (Car Rally).
 * `bedRule` marks Three in a Bed, whose last path index is its tiebreak.
 */
export type AroundTheClockRules = {
  path: readonly ClockTarget[];
  segmentRule: "ANY" | "OUTER_SINGLE" | "BED" | "EXACT";
  hitsRequired: 0 | 1 | 2 | 3;
  timed: boolean;
  lives?: number;
  gameOver?: true;
  race?: true;
  sharedClock?: true;
  hitsPerTarget?: readonly number[];
  bedRule?: "WEDGE" | "STRICT";
};

/**
 * Three in a Bed bookkeeping for one seat: the ring of each hit in the open
 * visit, and the darts (0..3) its tiebreak visit put in one bed, null until
 * that visit closes.
 */
export type BedProgress = {
  rings: readonly BedRing[];
  tiebreak: number | null;
};

/** A ring as Three in a Bed counts it: both singles are one ring. */
export type BedRing =
  "SINGLE" | "DOUBLE" | "TREBLE" | "OUTER_BULL" | "INNER_BULL";

/**
 * Around the Clock session state. `targetIndex` is the active index into the
 * session's path (the last index is BULL). Under Easy it can advance more
 * than once within a single visit — a visit's remaining darts aim at
 * whatever target is now active. `dartsThisVisit` counts darts thrown in the
 * open visit (0..2); it reads 0 exactly when the last dart closed a visit.
 * `hitsThisVisit` counts hits in the open visit under a 1/2/3-dart
 * difficulty; `laps` counts timed-run restarts at the bull. Both read 0
 * under V1. `hitsOnTarget` counts hits kept on the active Car Rally target;
 * `bed` is Three in a Bed's bookkeeping. Every field is a fold over the fact
 * log, never accumulated.
 */
export type AroundTheClockSeatState = SeatState & {
  targetIndex: number;
  dartsThisVisit: number;
  hitsThisVisit: number;
  laps: number;
  lives?: number;
  visitHit?: boolean;
  hitsOnTarget?: number;
  bed?: BedProgress;
  status: "IN_PROGRESS" | "COMPLETE" | "OUT";
};

/** Around the Clock's Track extras: timed-run laps completed, hits kept on a Car Rally target, Three in a Bed's bookkeeping. */
type AroundTheClockTrackExt = {
  laps: number;
  hitsOnTarget?: number;
  bed?: BedProgress;
};

/** Lives bookkeeping for a Track seat: lives left (null = no lives rule) and whether the open visit has hit. */
export type LivesTrackExt = { lives: number | null; visitHit: boolean };

/** Around the Clock's engine-internal seat ext: laps plus the lives rule. */
export type AroundTheClockLivesExt = AroundTheClockTrackExt & LivesTrackExt;

export type AroundTheClockState = MultiSeatState<AroundTheClockSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  timerExpired: boolean;
};

/**
 * One Ten Up One Down attempt as the player reports it. An attempt is a single
 * visit at the current target, so the input describes the whole visit rather
 * than three darts. `checkedOut` alone never wins: the finishing dart must land
 * in a double, which is what `finishedOnDouble` says. A bust is reported the
 * same way any other failure is — `checkedOut: false` — because a bust voids
 * the visit and, with one visit per attempt, ends the attempt.
 */
export type TuodAttemptInput = {
  checkedOut: boolean;
  dartsUsed?: DartCount;
  dartsAtDouble?: DartCount;
  finishedOnDouble?: boolean;
};

/**
 * Every input `TuodEngine.record()` accepts. A `TuodAttemptInput` is a whole
 * visit reported by the keypad; a `DartObservation` is one board-tapped dart,
 * discriminated by the presence of `hitZoneKey` — mirrors `OneTwentyOneInput`.
 */
export type TuodInput = TuodAttemptInput | DartObservation;

/**
 * One seat's ladder in a Ten Up One Down session. `currentTarget`,
 * `remainingInAttempt`, `attempts`, `successes` and `failures` are folded
 * from the fact log on every read — the ladder position is never
 * accumulated. `remainingInAttempt` is the live countdown inside the open
 * attempt, equal to `currentTarget` whenever no attempt is open, exactly
 * like `OneTwentyOneSeatState.remainingInAttempt`.
 */
export type TuodSeatState = SeatState & {
  currentTarget: number;
  remainingInAttempt: number;
  attempts: number;
  successes: number;
  failures: number;
};

/**
 * Ten Up One Down session state. Score-compare: both seats always play out
 * their own full duration budget, then whichever reached the higher target
 * wins — `status`/`winningSideKey` resolve only once every seat has.
 * `timerExpired` is the one field the log cannot derive: the MINUTES
 * countdown lives in `game.store.ts`, so expiry arrives through
 * `TuodEngine.expireTimer()` exactly as it does for Score Training, never by
 * writing to this object, which is a copy.
 */
export type TuodState = MultiSeatState<TuodSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  timerExpired: boolean;
};

/**
 * `SINGLE` is the unbanded value recorded by keypad capture, which has no
 * coordinate and therefore cannot know its band; coordinate capture always
 * resolves to `INNER_SINGLE` or `OUTER_SINGLE`.
 */
/** A ship of the Battleship Darts fleet (`battleship-darts.md` §The fleet). */
export type BattleshipShipKey =
  "AIRCRAFT_CARRIER" | "FRIGATE" | "CRUISER" | "DESTROYER" | "SUBMARINE";

/** A `dart_declarations` key (seed `0090`): a miss, or a hit or a hit-and-sunk on one ship. */
export type DartDeclarationKey =
  "MISS" | `HIT_${BattleshipShipKey}` | `SUNK_${BattleshipShipKey}`;

export type DartZoneKey =
  | "SINGLE"
  | "INNER_SINGLE"
  | "OUTER_SINGLE"
  | "DOUBLE"
  | "TREBLE"
  | "OUTER_BULL"
  | "INNER_BULL"
  | "MISS";

export type StageTypeKey =
  "MATCH" | "SET" | "LEG" | "ROUND" | "EXERCISE_BLOCK" | "EXERCISE_SECTION";

export type BoardTarget =
  | { kind: "NUMBER"; number: number }
  | { kind: "DOUBLE"; number: number }
  | { kind: "TREBLE"; number: number }
  | { kind: "BULL" };

/** A number-less Track target: any double (the bullseye included), any treble, or the outer bull alone. */
export type ZoneTarget =
  { kind: "ANY_DOUBLE" } | { kind: "ANY_TREBLE" } | { kind: "OUTER_BULL" };

/** The single of a number, in either ring; a `NUMBER` target takes any bed. */
export type SingleTarget = { kind: "SINGLE"; number: number };

/** An Around the Clock path entry: one bed of the board, or the outer bull alone. */
export type ClockTarget = BoardTarget | { kind: "OUTER_BULL" };

/** The order an Around the Clock path takes its numbers in. */
export type ClockDirection =
  "LOW_TO_HIGH" | "HIGH_TO_LOW" | "CLOCKWISE" | "COUNTER_CLOCKWISE";

/** A Track path entry: one bed of the board, or a whole zone. */
export type TrackTarget = BoardTarget | ZoneTarget | SingleTarget;

/** A Track seat's lifecycle: still throwing, finished the path, or knocked out. */
type TrackStatus = "IN_PROGRESS" | "DONE" | "OUT";

/**
 * One seat under the Track kernel: progress along its path, running score,
 * the open visit's dart and hit counts, and game-owned extras in `ext`.
 */
export type TrackSeat<TExt> = SeatState & {
  targetIndex: number;
  score: number;
  dartsThisVisit: number;
  hitsThisVisit: number;
  status: TrackStatus;
  ext: TExt;
};

/** Points per zone for a Track ruleset: one row for NUMBER targets, one for BULL; an absent zone scores 0. */
export type PointsTable = {
  readonly number: Partial<Record<DartZoneKey, number>>;
  readonly bull: Partial<Record<DartZoneKey, number>>;
};

/** A dart as the Track kernel judged it against the seat's target. */
export type JudgedDart<TTarget extends TrackTarget = BoardTarget> = {
  observation: DartObservation;
  target: TTarget;
  hit: boolean;
  points: number;
};

/** Chain bookkeeping for a Track seat (Target Scoring): the live chain, the best finished chain per path index, and hits so far. */
export type ChainTrackExt = {
  chain: number;
  finishedBest: (number | null)[];
  hits: number;
};

/** Sequence bookkeeping for a sequence-walking Track seat: the live chain, the best chain a miss ended, hits so far, and full passes through the path. */
export type SequenceTrackExt = {
  chain: number;
  finishedBest: number | null;
  hits: number;
  sequences: number;
};

/** Per-target bookkeeping for a Track seat (Hit Count): darts thrown at the current target, and hits per path index. */
export type TargetTallyExt = {
  dartsOnTarget: number;
  hitsPerTarget: number[];
};

/** A restarting game's Track extras: its finished runs, or null when it plays one run. */
export type RunsTrackExt = { runs: RunTally | null };

/** Completed walks of a repeating path. */
export type PassTrackExt = {
  passes: number;
};

/** A ladder's furthest index reached, kept as the seat moves up and down. */
export type LadderTrackExt = { highestIndex: number };

/** Index change by visit hit count; a count the table lacks does not move the seat. */
export type MoveTable = Readonly<Record<number, number>>;

/** Hit Count's Track extras. */
export type HitCountTrackExt = TargetTallyExt & PassTrackExt;

/** Halve-It's Track extras: the per-target tally, passes, and blank visits. */
export type HalveItTrackExt = TargetTallyExt &
  PassTrackExt & {
    halvings: number;
  };

/** Doubles Snakes & Ladders' Track extras: the per-level tally, the furthest level, and closed visits. */
export type SnakesLaddersTrackExt = TargetTallyExt &
  LadderTrackExt & {
    rounds: number;
  };

/** Points per round for a Track seat whose path is cut into equal rounds (SwitchBlade). */
export type RoundTallyExt = {
  roundTotals: number[];
};

/** SwitchBlade's Track extras. */
export type SwitchbladeTrackExt = RoundTallyExt & PassTrackExt;

/** A visit-close bonus table: the bonus a visit's hit count earns; a count it does not name earns no lock. */
export type LockBonus = Readonly<Partial<Record<number, number>>>;

/** A Track seat's checkpoint: the path index of its last lock, and how many locks it made. */
export type LockTrackExt = {
  lastLock: number | null;
  locks: number;
};

/** Doubles Lock's Track extras: the checkpoint, passes, and darts per pass. */
export type DoublesLockTrackExt = LockTrackExt &
  PassTrackExt & {
    dartsThisPass: number;
    dartsPerPass: number[];
  };

/**
 * What the player did, as observed at input time — the engine's only input.
 * `locationX` / `locationY` are the landing point in regulation millimetres
 * (origin bull centre, y increasing downward), present only for VISUAL_BOARD
 * capture and null together when the landing point was never seen.
 */
export type DartObservation = {
  hitTargetNumber: number | null;
  hitZoneKey: DartZoneKey;
  locationX: number | null;
  locationY: number | null;
  /** The aim the thrower declared before this dart, when the game asks for one (Snooker Darts' called colour); it wins over the engine's own intent. */
  intent?: DartIntent;
  /** The result another seat declared for this dart, when the game asks for one (Battleship Darts' defender call); stored as the fact's `declaredResultKey`. */
  declaredResultKey?: DartDeclarationKey | null;
  /** Numbers the player picked after this dart landed, in pick order (Neighbours' Double neighbour, a bull's open numbers); stored as the fact's `picks`. */
  picks?: number[];
};

/** Score Training accepts a visit total under QUICK_SCORE, one dart under VISUAL_BOARD. */
export type ScoreTrainingInput = number | DartObservation;

/**
 * One row of `darts`. `score` is the actual board score, never a game-specific
 * point value. The location pair is written together or not at all, mirroring
 * `chk_dart_location_pair`.
 */
export type DartFact = {
  sequence: number;
  intendedTargetNumber: number | null;
  intendedZoneKey: DartZoneKey | null;
  hitTargetNumber: number | null;
  hitZoneKey: DartZoneKey;
  score: number;
  locationX: number | null;
  locationY: number | null;
  /** The declared result (`darts.declared_result_id`, migration `0057`); absent or null when the game declares none. */
  declaredResultKey?: DartDeclarationKey | null;
  /** The numbers picked with the dart, in pick order (`dart_picks`, migration `0058`); absent when the game picks none. */
  picks?: number[];
};

/**
 * One row of `turns`. `totalScore` is the counted board score — 0 for a void
 * visit, never negative. `completedAt` is the client-observed end of the visit
 * (`06-Spec/04-Runtime-Layer.md`), so it is stamped when the visit resolves and
 * stays null while the visit is still open.
 *
 * `participantRef` is the seat that threw the visit — the engine mints it
 * exactly as it mints `clientKey`, `sequence` and `completedAt`, which is what
 * lets one session's log hold several throwers.
 */
export type TurnFact = {
  clientKey: string;
  stageClientKey: string;
  participantRef: string;
  sequence: number;
  completedAt: string | null;
  totalScore: number;
  kept?: boolean;
  darts: DartFact[];
};

/** One row of `exercise_stages`. */
export type StageFact = {
  clientKey: string;
  stageTypeKey: StageTypeKey;
  parentClientKey: string | null;
  sequence: number;
};

export type EngineFacts = {
  stages: StageFact[];
  turns: TurnFact[];
};

/** One visit's darts, plus the remaining score it opened against. */
export type CheckoutVisitDarts = {
  startingRemaining: number;
  darts: readonly DartFact[];
};

/**
 * A checkout visit plus the counted total its engine recorded for it --
 * `turns.total_score`, which is 0 for a busted 501/121 visit and for every
 * failed TUOD attempt, while the visit's darts keep their real board scores.
 *
 * Separate from `CheckoutVisitDarts` because only a reader that subtracts
 * darts from a total built out of `turns.total_score` needs it
 * (`scoring-average.module.ts`); the classifier and the highest-checkout
 * reader work off the darts alone and should not have to supply it.
 */
export type CheckoutVisitTotals = CheckoutVisitDarts & {
  countedTotal: number;
};

/** The largest successful checkout finish, how many times it was hit, and the session of the first such finish (`null` when the visits carry no session id). */
export type HighestCheckout = {
  value: number;
  timesHit: number;
  sessionId: string | null;
};

/** One dart's classification against the remaining score it was thrown at. */
export type DartOutcome = "HIT" | "MISS" | "NOT_ATTEMPT";

/** A pointer position in client (viewport) pixels. */
export type BoardPointer = {
  clientX: number;
  clientY: number;
};

/** A point on the board in millimetres, or null when the transform is unavailable. */
export type BoardCoordinate = {
  x: number;
  y: number;
};

export type ScreenToBoard = (pointer: BoardPointer) => BoardCoordinate | null;

/** Which hand throws, so the magnifier is never placed under the throwing thumb. */
export type Handedness = "LEFT" | "RIGHT";

/** Where to draw the magnifier, relative to the pointer, in viewport pixels. */
export type MagnifierPlacement = {
  offsetX: number;
  offsetY: number;
};

/** Which side of the pointer the magnifier sits on, decided once per gesture. */
export type MagnifierSide = {
  x: "left" | "right";
  y: "above" | "below";
};

export type BoardInputOptions = {
  toBoard: ScreenToBoard;
  onCommit: (observation: DartObservation) => void;
  handedness?: Handedness;
  viewport?: { width: number; height: number };
  magnifierSize?: number;
  /**
   * Reads the board SVG's current screen scale, in pixels per board
   * millimetre. Supplied as a closure (mirroring `toBoard`) rather than a
   * plain number so the controller can re-read it on every access — the
   * board is `w-full`, so this changes with viewport width.
   */
  pxPerMm?: () => number;
};

export type BoardInputController = {
  readonly active: boolean;
  readonly preview: BoardHit | null;
  readonly point: BoardCoordinate | null;
  readonly placement: MagnifierPlacement | null;
  /**
   * The magnifier's diameter in pixels, as this controller clamps for. The view
   * renders the magnifier at exactly this size — it is published here so the
   * rendered box and the placement clamp cannot hold separate copies of the
   * number and drift apart.
   */
  readonly magnifierSize: number;
  /**
   * Pixels per board millimetre at the board's current displayed size,
   * recomputed on every read. The magnifier multiplies this by its own
   * zoom factor so magnification stays a fixed multiple of the displayed
   * board rather than a fixed absolute scale.
   */
  readonly pxPerMm: number;
  press(pointer: BoardPointer): void;
  move(pointer: BoardPointer): void;
  release(): void;
  cancel(): void;
  commitUnseen(): void;
};

/**
 * Which stage shape an engine has, so the shared rota can derive the active
 * seat for both. `SHARED`: one stage instance holds every seat's turns,
 * interleaved — an X01 leg, where a checkout ends the stage for all seats at
 * once. `PER_SEAT`: one stage instance per seat per round — seat 2's round 4
 * is not seat 1's round 4.
 */
export type StageOwnership = "SHARED" | "PER_SEAT";

/**
 * What a dart was aimed at. A target number may stand without a zone when any
 * ring counts (Snooker Darts' called colour; migration `0056` dropped
 * `chk_dart_target_consistency`); ring accuracy reads only darts with a zone.
 */
export type DartIntent = {
  intendedTargetNumber: number | null;
  intendedZoneKey: DartZoneKey | null;
};

/** One seat's entry in a score-compare, reduced to what deciding needs. */
export type ScoreCompareSeat = {
  sideKey: string;
  completed: boolean;
  metric: number;
};

/** A whole match's resolution: its status and the side that took it. */
export type MatchOutcome = {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
};

/** One modal context row: left parts in order, plus the right-hand value. */
export type SessionContextRow = {
  title: string | null;
  stage: string | null;
  round: string | null;
  value: string | null;
};

export type SessionContextInput = {
  gameTypeKey: string | null;
  sessionId: string | null;
  configSnapshot: unknown;
  facts: EngineFacts;
  timerExpired: boolean;
};

export type SessionContextOptions = {
  expectedSessionId?: string | null;
  fallbackTitle?: string | null;
};

/**
 * One in-progress session's progress line for an active-session card:
 * sentence-case `detail` (`vs Dartbot · Leg 3 · First to 3 · 2–0`) and an
 * optional headline value with its uppercase mono label (`TO GO`).
 */
export type SessionProgress = {
  detail: string;
  big: { value: string; label: string } | null;
};

/** A race to a number of legs or sets (`501_V2`); `count` is odd under `BEST_OF`. */
export type RaceSpec = { mode: "FIRST_TO" | "BEST_OF"; count: number };

/** Win by 2 legs, bounded by sudden death at `cap`-`cap`. */
export type WinByTwo = { cap: number; scope: "EVERY_SET" | "DECIDING_SET" };

/** Which dart opens a leg; darts thrown before it score nothing. */
export type X01InRule = "STRAIGHT_IN" | "DOUBLE_IN" | "MASTER_IN";

/** Which dart may finish a leg. */
export type X01OutRule = "DOUBLE_OUT" | "MASTER_OUT" | "STRAIGHT_OUT";

/** The pair of rules a 501 session plays: how a leg opens and how it finishes. */
export type X01Rules = { inRule: X01InRule; outRule: X01OutRule };

/** A 501 match format, normalised across ruleset versions (`matchFormatOf`). */
export type MatchFormat = {
  legs: RaceSpec;
  sets: RaceSpec | null;
  winByTwo: WinByTwo | null;
};

/** One set's leg tally and winner; a match without sets folds as one set. */
export type SetFold = {
  legsWon: Readonly<Record<string, number>>;
  winner: string | null;
};

/**
 * A match folded from its leg winners: one `SetFold` per set played (or the
 * single open set), sets won per side, and the match winner (null while open).
 * `decidingSet` flags the set that can end the match; `suddenDeath` flags a
 * leg race where two sides sit at the margin cap with no winner yet.
 */
export type MatchFold = {
  sets: SetFold[];
  setsWon: Readonly<Record<string, number>>;
  winner: string | null;
  decidingSet: boolean;
  suddenDeath: boolean;
};

/** The two fields the dart engine shell reads from any folded state. */
export type ShellState = { activeParticipantRef: string; status: string };

/** A point on the board in millimetres from the bull centre, y downward. */
export type BoardPointMm = { x: number; y: number };

/** A coin face in the who-throws-first toss. */
export type CoinFace = "heads" | "tails";

/** Which side won a starter contest (0 or 1), or a tie that must be rethrown. */
export type StarterResult = 0 | 1 | "tie";

/**
 * How a Checkout ruleset judged one visit (Pattern 18 §Rule-kernel
 * families): a checkout in `darts` darts, a bust, a closed visit short of
 * zero, a visit still open, or `FAIL`, the attempt dead now whatever visits
 * remain (an unreachable remainder).
 */
export type VisitVerdict =
  | { kind: "CHECKOUT"; darts: number }
  | { kind: "BUST" }
  | { kind: "SPENT"; remaining: number }
  | { kind: "OPEN"; remaining: number; darts: number }
  | { kind: "FAIL" };

/**
 * One seat on the Checkout kernel: the open attempt's `target`, the score
 * its current visit started from (`visitStart`) and the live `remaining`;
 * `ext` is the ruleset's own bookkeeping.
 */
export type CheckoutSeat<TExt> = {
  target: number;
  visitStart: number;
  remaining: number;
  dartsInVisit: number;
  visitIndex: number;
  attemptIndex: number;
  attempts: number;
  checkouts: number;
  status: "IN_PROGRESS" | "DONE" | "WON";
  ext: TExt;
};

/**
 * One seat on the Visit points kernel: closed `visits` and their summed
 * `points`, the latest closed total, and the open visit's dart sum and
 * dart count (`openTotal`/`dartsInVisit`, both 0 when none is open).
 * `voids` and `busts` count closed visits the rules voided or busted;
 * `scoringVisits` counts closed visits that booked points.
 */
export type VisitPointsSeat = {
  visits: number;
  points: number;
  lastVisitTotal: number | null;
  openTotal: number;
  dartsInVisit: number;
  dartsThrown: number;
  voids: number;
  busts: number;
  scoringVisits: number;
};

/**
 * One seat of an Elimination match (`elimination-kernel.module.ts`): its
 * lives, whether it is out, and the game-owned `ext`.
 */
export type EliminationSeat<TExt> = {
  participantRef: string;
  sideKey: string;
  lives: number;
  out: boolean;
  ext: TExt;
};

/**
 * One seat's change from one dart. `livesDelta` is clamped so lives never go
 * below 0; `ext` replaces the seat's ext. A change to a seat already out is
 * ignored.
 */
export type SeatChange<TExt> = {
  participantRef: string;
  livesDelta?: number;
  ext?: TExt;
};

/** A closed visit as an Elimination ruleset sees it: who threw, the darts, and whether the visit was kept. */
export type ClosedVisit = {
  participantRef: string;
  darts: readonly DartObservation[];
  kept: boolean;
};

/** What a closed visit causes: seat changes, and the next shared state. */
export type VisitOutcome<TExt, TShared> = {
  changes: readonly SeatChange<TExt>[];
  shared: TShared;
};

/** An Elimination match folded from its darts: seats, out order, outcome and the seat to throw. */
export type EliminationMatch<TExt, TShared = undefined> = {
  seats: EliminationSeat<TExt>[];
  shared: TShared;
  outOrder: string[];
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  activeParticipantRef: string;
};

/** Killer's seat extras: its number, Killer status, lives taken, darts to become a Killer, darts thrown. */
export type KillerExt = {
  number: number;
  killer: boolean;
  livesTaken: number;
  dartsToKiller: number | null;
  dartsThrown: number;
};

/** One Killer seat as the play screen reads it: its number, lives, Killer status, out, and its tallies. */
export type KillerSeatState = SeatState & {
  number: number;
  lives: number;
  killer: boolean;
  out: boolean;
  livesTaken: number;
  dartsToKiller: number | null;
  dartsThrown: number;
};

/** Killer's folded state: seats, the order seats went out, and the outcome. */
export type KillerState = MultiSeatState<KillerSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  outOrder: string[];
  seats: KillerSeatState[];
};

/**
 * One Fives seat: its running `total` of fives points, closed `visits`, the
 * `voids` and `busts` among them, the `scoringVisits` that booked points, and
 * the open visit's dart sum and count.
 */
export type FivesSeatState = SeatState & {
  total: number;
  visits: number;
  voids: number;
  busts: number;
  scoringVisits: number;
  openTotal: number;
  dartsInVisit: number;
};

/** Fives' folded state: seats and the outcome; the first seat to exactly 51 wins at once. */
export type FivesState = MultiSeatState<FivesSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  seats: FivesSeatState[];
};

/**
 * One Ace seat: its running `total` of Ace points over its closed `visits`
 * (rounds), the points of each of those rounds, extra rounds included, the
 * open visit's `openPoints` and `dartsInVisit`, and the `scoringVisits` that
 * booked a point.
 */
export type AceSeatState = SeatState & {
  total: number;
  roundPoints: readonly number[];
  visits: number;
  scoringVisits: number;
  openPoints: number;
  dartsInVisit: number;
};

/**
 * Ace's folded state: `target` is the number (25 for the bull) the active
 * seat throws at, `null` once the game is over; equal highest totals are a
 * `TIE`, the shared win, unless they play extra rounds.
 */
export type AceState = MultiSeatState<AceSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  target: number | null;
  seats: AceSeatState[];
};

/**
 * One seat of a Bull 500 game: the running total (points, never board
 * scores), closed visits and darts thrown, the best visit, the
 * points of the latest visit, open or closed, visits that scored, and the open visit's dart sum, dart count and unlock state.
 */
export type Bull500SeatState = SeatState & {
  total: number;
  visits: number;
  dartsThrown: number;
  bestVisit: number;
  latestPoints: number;
  scoringVisits: number;
  openTotal: number;
  dartsInVisit: number;
  unlocked: boolean;
  timed?: Bull500TimedRuns;
};

/**
 * A timed Bull 500 seat's runs: `run` is the one on the board, counted from 1,
 * `completed` the runs that reached the target, `bestVisits` the fewest visits of a
 * completed run (null before one) and `bestTotal` the highest total any run
 * reached.
 */
export type Bull500TimedRuns = {
  run: number;
  completed: number;
  bestVisits: number | null;
  bestTotal: number;
};

/** Bull 500's folded state: the seat and the outcome. An untimed game ends at the close of the visit that reaches the target, a timed one at the first closed visit after expiry. */
export type Bull500State = MultiSeatState<Bull500SeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  timerExpired: boolean;
  seats: Bull500SeatState[];
};

/**
 * One Gotcha seat: its running total toward the target, kills made and suffered, and
 * the visit-points counters it shares with the kernel's seat.
 */
export type GotchaSeatState = SeatState &
  Pick<
    VisitPointsSeat,
    "visits" | "dartsThrown" | "busts" | "openTotal" | "dartsInVisit"
  > & { total: number; killsMade: number; killsSuffered: number };

/** A race's folded state: the seats and the outcome, decided by the first seat home. */
type SeatRaceState<TSeat extends SeatState> = MultiSeatState<TSeat> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  seats: TSeat[];
};

/** Gotcha's folded state: the first seat on exactly the target wins at once. */
export type GotchaState = SeatRaceState<GotchaSeatState>;

/** How an Overs visit went against the seat's own target: the opening visit only sets it. */
export type OversJudgement = "OPEN" | "BEAT" | "FAIL";

/**
 * One Overs seat: the sum of its closed visits (for the average), closed
 * visits, the open board visit's total and darts, lives left, its target
 * (null before its opening visit), highest visit, how its last visit went,
 * times every seat still in was revived, and whether (and in which round)
 * it went out.
 */
export type OversSeatState = SeatState &
  Pick<VisitPointsSeat, "visits" | "openTotal" | "dartsInVisit"> & {
    total: number;
    lives: number;
    target: number | null;
    highest: number;
    last: OversJudgement | null;
    revivals: number;
    out: boolean;
    outRound: number | null;
  };

/** Overs' folded state: the round being played, seats still to throw in it, the order seats went out, and the last seat standing. */
export type OversState = MultiSeatState<OversSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  round: number;
  roundLeft: number;
  outOrder: string[];
  seats: OversSeatState[];
};

/** What a last-seat-standing fold (Knockout, High and Low) carries between visits: the shared target (null before the opening visit), the seat to throw, the round and the order seats went out. */
export type LastStandingWalk = {
  target: number | null;
  active: string;
  round: number;
  outOrder: string[];
};

/** A last-seat-standing seat's running tally: its kernel seat, highest visit and how its last visit went. */
export type LastStandingTally = {
  kernel: VisitPointsSeat;
  highest: number;
  last: unknown;
};

/** How a Knockout visit went against the shared target: the opening visit only sets it. */
export type KnockoutJudgement = "OPEN" | "SURVIVE" | "STRIKE";

/**
 * One Knockout seat: the sum of its closed visits (for the average), closed
 * visits, the open board visit's total and darts, its last closed visit's
 * total, strikes taken, highest visit, how its last visit went, whether it
 * is out, and its finishing place once out (last out is 2nd).
 */
export type KnockoutSeatState = SeatState &
  Pick<
    VisitPointsSeat,
    "visits" | "openTotal" | "dartsInVisit" | "lastVisitTotal"
  > & {
    total: number;
    strikes: number;
    highest: number;
    last: KnockoutJudgement | null;
    out: boolean;
    outPlace: number | null;
  };

/** Knockout's folded state: the shared target (null before the opening visit), the round, the order seats went out, and the last seat standing. */
export type KnockoutState = MultiSeatState<KnockoutSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  target: number | null;
  round: number;
  outOrder: string[];
  seats: KnockoutSeatState[];
};

/** How a High and Low visit went: setting the target (opening visit or re-throw), beating it, or missing it. */
export type HighAndLowJudgement = "SET" | "BEAT" | "MISS";

/**
 * One High and Low seat: the sum of its closed visits (for the average),
 * closed visits, the open board visit's total and darts, its last closed
 * visit's total, lives left, highest visit, how its last visit went, whether
 * it is out, and its finishing place once out (last out is 2nd).
 */
export type HighAndLowSeatState = SeatState &
  Pick<
    VisitPointsSeat,
    "visits" | "openTotal" | "dartsInVisit" | "lastVisitTotal"
  > & {
    total: number;
    lives: number;
    highest: number;
    last: HighAndLowJudgement | null;
    out: boolean;
    outPlace: number | null;
  };

/** High and Low's folded state: the shared target (null before the opening visit), the seat owing a re-throw, the round, the order seats went out. */
export type HighAndLowState = MultiSeatState<HighAndLowSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  target: number | null;
  rethrowRef: string | null;
  round: number;
  outOrder: string[];
  seats: HighAndLowSeatState[];
};

/**
 * One Shoot Out seat: its total over closed visits, closed visits, each
 * closed visit's score in order, its best visit, the numbers it closed in
 * order, and the open visit's points and dart count.
 */
export type ShootOutSeatState = SeatState & {
  total: number;
  visits: number;
  visitScores: number[];
  best: number;
  closed: number[];
  openPoints: number;
  dartsInVisit: number;
};

/**
 * Shoot Out's folded state: the numbers still open (ascending), the active
 * visit's multiplier (the open count when it started), and the outcome;
 * equal highest totals at the end are a `TIE` with no winner.
 */
export type ShootOutState = MultiSeatState<ShootOutSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  open: number[];
  multiplier: number;
  seats: ShootOutSeatState[];
};

/**
 * One Scram seat: its Scorer total, its best Scorer visit, the darts it took
 * as Stopper to close the board (0 until its Stopper phase ends), and its
 * role in the current phase (`DONE` once both phases are over).
 */
export type ScramSeatState = SeatState & {
  total: number;
  best: number;
  stopDarts: number;
  role: "STOPPER" | "SCORER" | "DONE";
};

/**
 * Scram's folded state: the phase (1 or 2), the targets still open in it
 * (1–20 ascending, 25 the bull), the open visit's points and dart count, and
 * the outcome; equal Scorer totals at the end are a `TIE` with no winner.
 */
export type ScramState = MultiSeatState<ScramSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  phase: 1 | 2;
  open: number[];
  marks: Record<number, number>;
  visitPoints: number;
  dartsInVisit: number;
  seats: ScramSeatState[];
};

/**
 * One Steeplechase seat: its course `position` (index of the segment it must
 * clear next) and that segment's board number (`target`, 25 the bull), the
 * segments `cleared` (21 once finished), blank visits in a row on the current
 * segment (`stalls`), its closed visits, the open visit's dart count, its
 * status, and for a seat that is out the turn index it fell on (`outOrder`).
 */
export type SteeplechaseSeatState = SeatState & {
  position: number;
  target: number;
  cleared: number;
  stalls: number;
  visits: number;
  dartsInVisit: number;
  status: "IN_PROGRESS" | "FINISHED" | "OUT";
  outOrder: number | null;
};

/** Steeplechase's folded state: always a winner once `COMPLETE` (the finisher, or the furthest when every seat fell). */
export type SteeplechaseState = MultiSeatState<SteeplechaseSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  seats: SteeplechaseSeatState[];
};

/**
 * One Mulligan seat on its walk through the six numbers to the bull: the
 * numbers `closed` (also its `position` on the course), the current `target`
 * (25 the bull, null for any open number), the `marks` on it (on the furthest
 * open number in any order), the marks on every number in list order and how
 * many close one, every dart thrown (`darts`) and the marks among them
 * (`hits`, the bull finish included), the open visit's dart count and its
 * status.
 */
export type MulliganSeatState = SeatState & {
  position: number;
  target: number | null;
  closed: number;
  marks: number;
  numberMarks: number[];
  marksToClose: number;
  darts: number;
  hits: number;
  dartsInVisit: number;
  status: "IN_PROGRESS" | "FINISHED";
};

/** Mulligan's folded state: the configured `numbers` in closing order, and the first seat to hit the bull once `COMPLETE`. */
export type MulliganState = MultiSeatState<MulliganSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  numbers: number[];
  seats: MulliganSeatState[];
};

/** One Bingo Darts seat: its marks on its own `card` (in card order, three closes a number), its dart tallies and the open visit's dart count. */
export type BingoDartsSeatState = MarksSeatState & {
  card: number[];
  dartsInVisit: number;
};

/** Bingo Darts' folded state: every seat's card progress, and the first seat to close its card once `COMPLETE`. */
export type BingoDartsState = MultiSeatState<BingoDartsSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  seats: BingoDartsSeatState[];
};

/** One Shove Ha'penny seat: its marks on beds 1 to 9 (three close a bed), the marks it gifted to and lost past the opponent, darts thrown and the open visit's dart count. */
export type ShoveHapennySeatState = SeatState & {
  marks: number[];
  gifted: number;
  lost: number;
  darts: number;
  dartsInVisit: number;
};

/** Shove Ha'penny's folded state: both seats' beds; `winningSideKey` is the seat that closed all nine once `COMPLETE`. */
export type ShoveHapennyState = MultiSeatState<ShoveHapennySeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  seats: ShoveHapennySeatState[];
};

/** One Noughts and Crosses grid square: the exact bed that claims it (`noughts-and-crosses.md` §Config & presets). */
export type NoughtsAndCrossesSquare = {
  number: number;
  zone: DartZoneKey;
  label: string;
};

/** One Noughts and Crosses seat: its mark (seat 1 crosses, seat 2 noughts), whether it made the winning line, squares claimed, darts thrown and the open visit's dart count. */
export type NoughtsAndCrossesSeatState = SeatState & {
  mark: "X" | "O";
  won: boolean;
  claimed: number;
  darts: number;
  dartsInVisit: number;
};

/** Noughts and Crosses's folded state: each square's owner (side key) or null, the winning line once won; `COMPLETE` with no `winningSideKey` is a draw. */
export type NoughtsAndCrossesState =
  MultiSeatState<NoughtsAndCrossesSeatState> & {
    status: "IN_PROGRESS" | "COMPLETE";
    winningSideKey: string | null;
    owners: (string | null)[];
    winningLine: readonly number[] | null;
    seats: NoughtsAndCrossesSeatState[];
  };

/** One Bowls Darts seat: its running score, whether it reached the target, ends won, its best end, darts thrown, and this end's scoring darts by number (null for a dead dart in the bull or off the board). */
export type BowlsDartsSeatState = SeatState & {
  score: number;
  won: boolean;
  endsWon: number;
  bestEnd: number;
  darts: number;
  endHits: (number | null)[];
};

/** Bowls Darts's folded state (`bowls-darts.md` §An end): the end number, who throws its jack, the jack once set, the phase (the jack, the first visit by the other seat, the jack thrower's visit), the open visit's dart count, scoreless ends, the target; `winningSideKey` once a seat reaches it. */
export type BowlsDartsState = MultiSeatState<BowlsDartsSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  target: number;
  end: number;
  jackSeat: number;
  jack: number | null;
  phase: "JACK" | "FIRST" | "SECOND";
  visitDarts: number;
  scorelessEnds: number;
  seats: BowlsDartsSeatState[];
};

/** One Lawn Darts seat: its total, whether it stands on the winning total, ringers thrown over the game, this round's ringers, busted rounds and darts thrown. */
export type LawnDartsSeatState = SeatState & {
  score: number;
  won: boolean;
  ringers: number;
  roundRingers: number;
  busts: number;
  darts: number;
};

/** Lawn Darts's folded state (`lawn-darts-indoor.md` §Round): the round number, the seat throwing (seat 1 first every round), the open visit's dart count; `winningSideKey` once a seat stands on exactly the winning total. */
export type LawnDartsState = MultiSeatState<LawnDartsSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  round: number;
  thrower: number;
  visitDarts: number;
  seats: LawnDartsSeatState[];
};

/** One Snooker Darts seat: its snooker points, reds and colours potted, fouls it conceded, its current and highest break (points), darts thrown, and whether it won. */
export type SnookerDartsSeatState = SeatState & {
  score: number;
  won: boolean;
  reds: number;
  colours: number;
  fouls: number;
  breakPoints: number;
  bestBreak: number;
  darts: number;
};

/** What the thrower must pot next (`snooker-darts.md` §Turn and break): any red, the colour it calls, or the fixed final colour. */
type SnookerPhase = "RED" | "COLOUR" | "FINAL";

/** Snooker Darts's folded state: the reds still on (1–15, or 1–6 in a short frame), the phase, the final colour's index (yellow 0 to black 5), the seat at the table, and `visitDarts` 1 while its break runs (a miss closes the turn); `winningSideKey` once the black is potted, null on a tie. */
export type SnookerDartsState = MultiSeatState<SnookerDartsSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  redsLeft: number[];
  phase: SnookerPhase;
  finalIndex: number;
  thrower: number;
  visitDarts: number;
  seats: SnookerDartsSeatState[];
};

/** One Battleship Darts seat, as the attacker: ships it has sunk (by type and in all), hits declared against the other fleet, and darts thrown. */
export type BattleshipDartsSeatState = {
  participantRef: string;
  sideKey: string;
  won: boolean;
  sunk: number;
  sunkByShip: Record<BattleshipShipKey, number>;
  hits: number;
  darts: number;
};

/** Battleship Darts's folded state: the seat throwing and its visit's darts so far (three a visit); `winningSideKey` once a seat sinks the eighth ship. */
export type BattleshipDartsState = MultiSeatState<BattleshipDartsSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  thrower: number;
  visitDarts: number;
  seats: BattleshipDartsSeatState[];
};

/** A Neighbours target beyond the numbers 1-20: the two bulls and Triple 20 (`neighbours.md` §Objective). */
export type NeighboursSpecialTarget = "RED_BULL" | "GREEN_BULL" | "TRIPLE_20";

/** One Neighbours seat's scorecard: the numbers 1-20 it has marked, the special targets it has marked, and darts thrown. */
export type NeighboursSeatState = {
  participantRef: string;
  sideKey: string;
  won: boolean;
  numbers: number[];
  specials: NeighboursSpecialTarget[];
  darts: number;
};

/** Neighbours's folded state: the seat throwing, its visit's darts so far and the throws the visit allows (three, plus bull extras); `winningSideKey` once a seat marks its 23rd target. */
export type NeighboursState = MultiSeatState<NeighboursSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  thrower: number;
  visitDarts: number;
  visitThrows: number;
  seats: NeighboursSeatState[];
};

/** A Tennis Darts half of the board (`tennis-darts.md` §The halves). */
export type TennisHalf = "LEFT" | "RIGHT";

/** One Tennis Darts seat: whether it took the match, sets won, games in the current set, points in the current game (or tiebreak), each finished set's games, match totals (games, points, aces, points won on serve and on return), darts thrown and the half-restricted total of its visit in the current point. */
export type TennisDartsSeatState = SeatState & {
  won: boolean;
  sets: number;
  games: number;
  points: number;
  setGames: number[];
  gamesWon: number;
  pointsWon: number;
  aces: number;
  servePointsWon: number;
  returnPointsWon: number;
  darts: number;
  visitTotal: number | null;
};

/** Tennis Darts's folded state: who serves this point, whether the server or the receiver throws, the half in play (and the half the latest dart was thrown at), the server's posted total, the tiebreak flag, the open visit's dart count and the set number; `winningSideKey` once a seat takes the majority of sets. */
export type TennisDartsState = MultiSeatState<TennisDartsSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  server: number;
  phase: "SERVE" | "RETURN";
  half: TennisHalf;
  visitHalf: TennisHalf;
  serverTotal: number | null;
  tiebreak: boolean;
  gameServer: number;
  pointInGame: number;
  /** Aces only: whether the server has landed a dart in the half this visit (Tennis Darts leaves it false). */
  serverReachedHalf: boolean;
  visitDarts: number;
  setNumber: number;
  setsToWin: number;
  seats: TennisDartsSeatState[];
};

/** Aces's folded state: the Tennis Darts match state; `visitTotal` and `serverTotal` count every dart, bulls as 2. */
export type AcesState = TennisDartsState;

/** How a Blackjack Darts visit ranks (`blackjack-darts.md` §Ranking), best first: 21 in two darts or fewer, 21 in three, a total of 20 or less, over 21. */
export type BlackjackRank = "BLACKJACK" | "TWENTY_ONE" | "TOTAL" | "BUST";

/** A finished Blackjack Darts visit: its total and how it ranks. */
export type BlackjackHand = { total: number; rank: BlackjackRank };

/** One Blackjack Darts seat: its visit of the round on the board as a running board-score `total`, the darts thrown, and once the visit is over (`done`) its `rank`. `lastHand` is its latest finished visit in any round, and `roundsWon` counts the rounds it won, null in a game of one round. */
export type BlackjackDartsSeatState = SeatState & {
  roundsWon: number | null;
  lastHand: BlackjackHand | null;
  total: number;
  darts: number;
  done: boolean;
  rank: BlackjackRank | null;
};

/** Blackjack Darts' folded state: the round on the board (counted from 1) of `rounds` and every seat's visit in it; `winningSideKey` is the single seat with the most rounds won once the last round is over, `TIE` when the most is shared. */
export type BlackjackDartsState = MultiSeatState<BlackjackDartsSeatState> & {
  round: number;
  rounds: number;
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  seats: BlackjackDartsSeatState[];
};

/** Blackjack Darts' only visit action: stop throwing and keep the visit's total. */
export type BlackjackDartsAction = { kind: "STICK" };

/** A Poker Darts hand category (`poker-darts.md` §Hands), best first; `NONE` is a hand with no live dart. */
export type PokerCategory =
  | "FIVE_PLUS"
  | "STRAIGHT_FLUSH"
  | "FOUR"
  | "FULL_HOUSE"
  | "FLUSH"
  | "STRAIGHT"
  | "THREE"
  | "TWO_PAIR"
  | "PAIR"
  | "HIGH"
  | "NONE";

/** The cards of one number in a hand: the number and how many cards it has. */
export type PokerGroup = { number: number; count: number };

/** A judged three-dart hand: its category and its groups, larger count first, then higher number. */
export type PokerHand = { category: PokerCategory; groups: PokerGroup[] };

/** One Poker Darts seat: points won, its best round-winning hand, the hand it threw this round (null until its visit closes), the open visit's darts and darts thrown. */
export type PokerDartsSeatState = SeatState & {
  points: number;
  bestWin: PokerHand | null;
  hand: PokerHand | null;
  visitDarts: Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">[];
  darts: number;
};

/** One played Poker Darts round: its number, whether it was sudden-death, and the single best hand's seat and hand, or none on a draw. */
type PokerRoundResult = {
  round: number;
  suddenDeath: boolean;
  winnerRef: string | null;
  hand: PokerHand | null;
};

/** Poker Darts' folded state: the round in play, the seats in it (`contenders`, every seat outside sudden-death), the rounds played, and once decided the winner. */
export type PokerDartsState = MultiSeatState<PokerDartsSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  round: number;
  suddenDeath: boolean;
  contenders: string[];
  rounds: PokerRoundResult[];
  seats: PokerDartsSeatState[];
};

/**
 * One Indy 500 seat: its running total toward 500 over closed visits, pit
 * stops cleared, busts, whether a pit stop is owed now (`owed`, after the open
 * visit's darts) and was at the open visit's start (`owedAtVisitStart`), and
 * the open visit's game points and darts.
 */
export type Indy500SeatState = SeatState &
  Pick<VisitPointsSeat, "visits" | "dartsThrown" | "busts" | "dartsInVisit"> & {
    total: number;
    pitStops: number;
    owed: boolean;
    owedAtVisitStart: boolean;
    openPoints: number;
  };

/** Indy 500's folded state: the first seat on exactly 500 wins at that dart. */
export type Indy500State = SeatRaceState<Indy500SeatState>;

/** A Castle seat's game-owned part on the Elimination kernel: its number, bricks and tallies. */
export type CastleExt = {
  number: number;
  bricks: number;
  built: number;
  removed: number;
  visits: number;
  crowned: boolean;
};

/** One Castle seat: its number, castle bricks (0–15), bricks built and removed from others, closed visits. */
export type CastleSeatState = SeatState & CastleExt;

/** Castle's folded state: the first seat to 15 bricks wins on that dart. */
export type CastleState = SeatRaceState<CastleSeatState>;

/** A Hare and Hounds seat's game-owned part on the Elimination kernel: its role, steps taken, the number its visit aims at, and closed visits. */
export type HareAndHoundsExt = {
  role: "HARE" | "HOUND";
  steps: number;
  aim: number;
  visits: number;
};

/** One Hare and Hounds seat: its role, steps taken, ring number now, the number its visit aims at, and closed visits. */
export type HareAndHoundsSeatState = SeatState &
  HareAndHoundsExt & { number: number };

/** Hare and Hounds' folded state: the Hare wins on its 20th step, the Hound on reaching the Hare's number or beyond. */
export type HareAndHoundsState = SeatRaceState<HareAndHoundsSeatState>;

/** A Football Darts seat's game-owned part on the Elimination kernel: goals, whether it holds the ball this visit, visits it won the ball in, and closed visits. */
export type FootballDartsExt = {
  goals: number;
  possession: boolean;
  possessions: number;
  visits: number;
};

/** One Football Darts seat: its goals, possession in the open visit, visits with possession won, and closed visits. */
export type FootballDartsSeatState = SeatState & FootballDartsExt;

/** Football Darts' folded state: the first seat to the goals set wins on that dart. */
export type FootballDartsState = SeatRaceState<FootballDartsSeatState>;

/** A Warfare seat's game-owned part on the Elimination kernel: its army, the soldiers (board numbers) still alive in it, enemy soldiers it took, its own lost to its darts, and darts thrown. */
export type WarfareExt = {
  army: "TOP" | "BOTTOM";
  alive: number[];
  lives: Record<number, number>;
  taken: number;
  friendlyFire: number;
  darts: number;
};

/** One Warfare seat: its army, live soldiers and tallies. */
export type WarfareSeatState = SeatState & WarfareExt;

/** Warfare's folded state: the seat whose army is emptied loses on that dart. */
export type WarfareState = SeatRaceState<WarfareSeatState>;

/**
 * One Gold Hunt seat: gold (3 per exact 181, the open visit's included),
 * the gold of each closed visit, extra rounds included, the running score,
 * wraps past 181, visits that earned gold, closed visits and the open
 * visit's darts.
 */
export type GoldHuntSeatState = SeatState & {
  gold: number;
  visitGold: readonly number[];
  running: number;
  wraps: number;
  hits: number;
  visits: number;
  dartsInVisit: number;
};

/** Gold Hunt's folded state: most gold after the last round wins; equal most gold is a `TIE`. */
export type GoldHuntState = MultiSeatState<GoldHuntSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  seats: GoldHuntSeatState[];
};

/**
 * One Golf Darts seat: the holes of the round, its stroke total over them so
 * far, strokes per closed visit in order (playoff visits after the round), closed visits, the
 * open visit's darts, the hole it plays next and the strokes the open
 * visit's last dart would bank (`null` before a dart).
 */
export type GolfDartsSeatState = SeatState & {
  holes: number;
  strokes: number;
  holeStrokes: number[];
  visits: number;
  dartsInVisit: number;
  hole: number;
  counting: number | null;
};

/** Golf Darts' folded state: the lowest total wins, a tie goes to the hole-1 playoff (`playoff` once it has started). */
export type GolfDartsState = MultiSeatState<GolfDartsSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  playoff: boolean;
  seats: GolfDartsSeatState[];
};

/** Golf Darts' one visit action: stop the open visit, banking its last dart. */
export type GolfDartsAction = { kind: "STOP" };

/** Where a fixed-visits game with a tie playoff stands: its status, the winning seat index, and the visits each seat throws before it is done for now. */
export type PlayoffStanding = {
  status: "IN_PROGRESS" | "COMPLETE";
  winner: number | null;
  needs: number[];
};

/** What `playoffStanding` reads per seat: closed visits, the total over the regular visits, and the value of its `round`-th playoff visit. */
export type PlayoffSeats = {
  visits: readonly number[];
  totals: readonly number[];
  playoff: (seat: number, round: number) => number;
};

/** One closed Bowling Darts frame: the pins each dart counted, each dart's mark (`X`, `/`, `-` or its pins) and its score (`null` while a bonus dart is unthrown). */
export type BowlingFrame = {
  pins: number[];
  marks: string[];
  score: number | null;
};

/**
 * One Bowling Darts seat: its running total (bonus darts count as they are
 * thrown), its closed frames 1-10, its tie-break frames' pins, closed
 * visits, the open frame's darts, the frame it plays next (11 onward is a
 * tie-break) and the pins standing in the open rack.
 */
export type BowlingDartsSeatState = SeatState & {
  total: number;
  frames: BowlingFrame[];
  tieBreaks: number[];
  visits: number;
  dartsInVisit: number;
  frame: number;
  standing: number;
};

/** Bowling Darts' folded state: the highest total wins, a tie goes to tie-break frames (`playoff` once one is owed or thrown). */
export type BowlingDartsState = MultiSeatState<BowlingDartsSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  playoff: boolean;
  seats: BowlingDartsSeatState[];
};

/** A DOLF dart's name on its hole: treble −2, double −1, single 0, anything else +1 (`dolf.md` §Visit). */
export type DolfDartName = "EAGLE" | "BIRDIE" | "PAR" | "BOGEY";

/**
 * One DOLF seat: the first and last hole of the round, its total against par over closed holes, each closed
 * hole's score in order, its eagle/birdie/par/bogey counts, bonus darts
 * earned, closed visits, the open visit's darts, the hole it plays next,
 * and the open hole's score so far and counted darts left.
 */
export type DolfSeatState = SeatState & {
  firstHole: number;
  lastHole: number;
  total: number;
  holeScores: number[];
  names: Record<DolfDartName, number>;
  bonusDarts: number;
  visits: number;
  dartsInVisit: number;
  hole: number;
  holeSoFar: number;
  dartsLeft: number;
};

/** DOLF's folded state: the lowest total after the last hole wins; level lowest totals are a `TIE` with no winner. */
export type DolfState = MultiSeatState<DolfSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  seats: DolfSeatState[];
};

/**
 * One English Cricket seat: the runs it batted over its closed batting
 * visits, its best visit's runs, the wickets it took bowling, its visits in
 * each role, and the open visit's dart total and count.
 */
export type EnglishCricketSeatState = SeatState & {
  runs: number;
  battingVisits: number;
  bestVisit: number;
  wickets: number;
  bowlingVisits: number;
  openTotal: number;
  dartsInVisit: number;
};

/**
 * English Cricket's folded state: the innings in play (1 or 2), its batter,
 * and whether the last turn closed the innings (its last wicket, or a chaser
 * ahead when the game stops there); the higher run total wins, equal totals draw.
 */
export type EnglishCricketState = SeatRaceState<EnglishCricketSeatState> & {
  innings: 1 | 2;
  batterRef: string;
  inningsClosedLastTurn: boolean;
};

/** A board bed: number and ring; both bulls carry a null number and the single beds are one ring. */
export type BedFact = {
  number: number | null;
  ring: "SINGLE" | "DOUBLE" | "TREBLE" | "OUTER_BULL" | "INNER_BULL";
};

/** Follow the Leader's game state beyond seats: the target, its leader, seats that failed since, and a seat owed a re-throw. */
export type FollowTheLeaderShared = {
  target: BedFact | null;
  leaderRef: string | null;
  failed: string[];
  retryRef: string | null;
};

/** Follow the Leader seats carry no extras. */
export type FollowTheLeaderExt = Record<string, never>;

/** Prisoner's seat extras: its target (21 once 20 is completed), darts sitting out this visit, the visit's dart budget, and the prisoners captured and darts imprisoned so far. */
export type PrisonerExt = {
  target: number;
  missed: number;
  sitting: number;
  budget: number;
  captured: number;
  imprisoned: number;
};

/** Prisoner's game state beyond seats: prisoners lodged per number, and the seat next to throw. */
export type PrisonerShared = {
  lodged: Readonly<Record<number, number>>;
  next: string | null;
};

/** One Follow the Leader seat as the play screen reads it: lives and whether it is out. */
export type FollowTheLeaderSeatState = SeatState & {
  lives: number;
  out: boolean;
};

/**
 * Follow the Leader's folded state: seats, out order and outcome, plus the
 * target, its leader, the visit phase (`OPENING` before any target, `LEAD`
 * at the leader's turn, else `MATCH`), whether the open visit matched, and
 * whether Stop and Keep are offered now.
 */
export type FollowTheLeaderState = MultiSeatState<FollowTheLeaderSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  outOrder: string[];
  seats: FollowTheLeaderSeatState[];
  target: BedFact | null;
  leaderRef: string | null;
  phase: "OPENING" | "MATCH" | "LEAD";
  matched: boolean;
  canStop: boolean;
  keepAllowed: boolean;
};

/** A Follow the Leader visit action: close the open visit after a match, or keep the target without throwing. */
export type FollowTheLeaderAction = { kind: "STOP" } | { kind: "KEEP" };

/**
 * One Prisoner seat as the play screen reads it: target (21 once 20 is
 * completed), darts held, darts sitting out its next visit, that visit's
 * dart budget, whether it is out, and prisoners captured and darts imprisoned.
 */
export type PrisonerSeatState = SeatState & {
  held: number;
  out: boolean;
  target: number;
  sitting: number;
  budget: number;
  captured: number;
  imprisoned: number;
};

/**
 * Prisoner's folded state: seats, out order and outcome (`wonBy` names how
 * the game was won), the prisoners lodged per number (numbers holding none
 * left out), and the darts the active seat has left to throw this visit.
 */
export type PrisonerState = MultiSeatState<PrisonerSeatState> & {
  status: "IN_PROGRESS" | "COMPLETE";
  winningSideKey: string | null;
  outOrder: string[];
  seats: PrisonerSeatState[];
  lodged: Record<number, number>;
  dartsLeft: number;
  wonBy: "COMPLETED_20" | "LAST_IN" | null;
};
