import type { OversSnapshot, Seated } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import {
  applyVisitPointsTurn,
  isKeypadVisitTotal,
  keypadVisitInput,
  closingVisitDarts,
  foldVisitPoints,
  visitRaceVisitOpen,
} from "./visit-points-kernel.module";
import { activeSeatState } from "./seat-state.module";
import type { DartGameSpec, VisitPointsRules } from "./interfaces";
import type {
  DartObservation,
  EngineFacts,
  OversJudgement,
  OversSeatState,
  OversState,
  TurnFact,
  VisitPointsSeat,
} from "./types";

/** Lives every seat starts with (`overs.md` §Config & presets). */
export const OVERS_LIVES = 3;

/** The highest total one three-dart visit can score. */
const OVERS_MAX_VISIT = 180;

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

/** Overs V1 as Visit points rules: a visit's points are its board total. */
const OVERS_RULES: VisitPointsRules = {
  dartsPerVisit: DARTS_PER_VISIT,
  points: (total) => total,
};

/**
 * One closed visit against the seat's own target (`overs.md` §Each later
 * visit): the first visit has none and only sets it (`OPEN`); a total
 * strictly above it is `BEAT`; equal or below, a 0 included, is `FAIL`.
 */
export function judgeOversVisit(
  target: number | null,
  total: number,
): OversJudgement {
  if (target === null) return "OPEN";
  return total > target ? "BEAT" : "FAIL";
}

type OversTally = {
  kernel: VisitPointsSeat;
  lives: number;
  target: number | null;
  highest: number;
  last: OversJudgement | null;
  revivals: number;
  outRound: number | null;
};

const freshTally = (): OversTally => ({
  kernel: foldVisitPoints([], OVERS_RULES),
  lives: OVERS_LIVES,
  target: null,
  highest: 0,
  last: null,
  revivals: 0,
  outRound: null,
});

/** Applies one closed visit to its thrower: a fail costs a life, and the total becomes the target either way. */
function judgeTally(tally: OversTally): void {
  const total = tally.kernel.lastVisitTotal ?? 0;
  tally.last = judgeOversVisit(tally.target, total);
  if (tally.last === "FAIL") tally.lives -= 1;
  tally.target = total;
  tally.highest = Math.max(tally.highest, total);
}

/**
 * Ends a round (`overs.md` §Out, §Ends when): when every seat in it has lost
 * its last life, each gets one back; otherwise the seats on no lives go out.
 * Returns the seats that play the next round, in seat order.
 */
function closeRound(
  round: readonly string[],
  tallies: Map<string, OversTally>,
  roundNumber: number,
  outOrder: string[],
): string[] {
  const fallen = round.filter((ref) => tallies.get(ref)!.lives === 0);
  if (fallen.length === round.length) {
    for (const ref of fallen) {
      const tally = tallies.get(ref)!;
      tally.lives = 1;
      tally.revivals += 1;
    }
    return [...round];
  }
  for (const ref of fallen) {
    tallies.get(ref)!.outRound = roundNumber;
    outOrder.push(ref);
  }
  return round.filter((ref) => tallies.get(ref)!.lives > 0);
}

/**
 * Folds the whole fact log into Overs' state on one `SHARED` stage: every
 * turn in write order through its thrower's Visit points seat, each closed
 * visit judged against that seat's own target, and a round closed once every
 * seat still in has thrown. One seat left at a round's end wins.
 */
export function foldOversState(
  facts: EngineFacts,
  config: Seated<OversSnapshot>,
): OversState {
  const tallies = new Map(
    config.seats.map((seat) => [seat.participantRef, freshTally()]),
  );
  let round = config.seats.map((seat) => seat.participantRef);
  let roundNumber = 1;
  let thrown = 0;
  const outOrder: string[] = [];
  for (const turn of facts.turns) {
    const tally = tallies.get(turn.participantRef);
    if (!tally) continue;
    const visitsBefore = tally.kernel.visits;
    tally.kernel = applyVisitPointsTurn(tally.kernel, turn, OVERS_RULES);
    if (tally.kernel.visits === visitsBefore) continue;
    judgeTally(tally);
    thrown += 1;
    if (thrown < round.length) continue;
    round = closeRound(round, tallies, roundNumber, outOrder);
    roundNumber += 1;
    thrown = 0;
  }
  const complete = round.length === 1;
  const open = facts.turns.at(-1)?.completedAt === null;
  const active = open ? facts.turns.at(-1)!.participantRef : round[thrown];
  const seats: OversSeatState[] = config.seats.map((seat) => {
    const tally = tallies.get(seat.participantRef)!;
    return {
      participantRef: seat.participantRef,
      sideKey: seat.sideKey,
      total: tally.kernel.points,
      visits: tally.kernel.visits,
      openTotal: tally.kernel.openTotal,
      dartsInVisit: tally.kernel.dartsInVisit,
      lives: tally.lives,
      target: tally.target,
      highest: tally.highest,
      last: tally.last,
      revivals: tally.revivals,
      out: !round.includes(seat.participantRef),
      outRound: tally.outRound,
    };
  });
  const winner = complete
    ? seats.find((seat) => seat.participantRef === round[0])!
    : null;
  return {
    activeParticipantRef: winner?.participantRef ?? active,
    status: winner ? "COMPLETE" : "IN_PROGRESS",
    winningSideKey: winner?.sideKey ?? null,
    round: roundNumber,
    roundLeft: round.length - thrown,
    outOrder,
    seats,
  };
}

/**
 * Whether a visit of `total` by the active seat ends the game: only the
 * round's last visit can, and only when it leaves exactly one seat in the
 * round with a life (none left is a revival, not an end).
 */
export function oversVisitEndsGame(state: OversState, total: number): boolean {
  if (state.status !== "IN_PROGRESS" || state.roundLeft !== 1) return false;
  const thrower = activeSeatState(state);
  const failed = judgeOversVisit(thrower.target, total) === "FAIL";
  const alive = state.seats.filter(
    (seat) =>
      !seat.out && seat.lives - (seat === thrower && failed ? 1 : 0) > 0,
  );
  return alive.length === 1;
}

function oversWouldComplete(
  state: OversState,
  input: DartObservation | number,
  _config: Seated<OversSnapshot>,
  open: TurnFact | null,
): boolean {
  if (typeof input === "number") {
    return open === null && isKeypadVisitTotal(input, OVERS_MAX_VISIT)
      ? oversVisitEndsGame(state, input)
      : false;
  }
  const darts = closingVisitDarts(open, input, DARTS_PER_VISIT);
  if (darts === null) return false;
  return oversVisitEndsGame(
    state,
    darts.reduce((sum, dart) => sum + dart.score, 0),
  );
}

/**
 * Overs' rules for the dart engine shell over one `SHARED` stage
 * (`overs.md`): a visit is three board darts or one keypad total, judged
 * against the thrower's own last visit; rounds skip seats that are out.
 */
const oversSpec: DartGameSpec<Seated<OversSnapshot>, OversState, number> = {
  rulesetVersionKey: "OVERS_V1",
  stageOwnership: "SHARED",
  fold: foldOversState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  isVisitOpen: visitRaceVisitOpen(DARTS_PER_VISIT),
  wouldComplete: oversWouldComplete,
  ...keypadVisitInput(OVERS_MAX_VISIT),
  coordinateCapture: true,
  liveTotal: true,
};

/** Overs engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class OversEngine extends dartGameEngineClass(oversSpec) {}

export const oversEngineFactory = dartGameEngineFactory(oversSpec, OversEngine);

registerEngineFactory(oversEngineFactory);
