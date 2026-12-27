import { OVERS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { OversEngineConfig, OversV2Snapshot } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import {
  foldVisitPoints,
  keypadVisitRaceSpec,
  stepClosesVisit,
  visitTotalSeatFields,
  VISIT_TOTAL_RULES,
} from "./visit-points-kernel.module";
import type {
  EngineFacts,
  OversJudgement,
  OversSeatState,
  OversState,
  VisitPointsSeat,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const oversRulesOf = (config: OversEngineConfig): OversV2Snapshot => ({
  ...OVERS_DEFAULTS,
  ...config,
});

/** The highest total one three-dart visit can score. */
const OVERS_MAX_VISIT = 180;

/**
 * One closed visit against the seat's own target (`overs.md` §Each later
 * visit): the first visit has none and only sets it (`OPEN`); a total
 * strictly past it in `direction` is `BEAT`; any other, an equal one
 * included, is `FAIL`.
 */
export function judgeOversVisit(
  target: number | null,
  total: number,
  direction: OversV2Snapshot["direction"] = "OVER",
): OversJudgement {
  if (target === null) return "OPEN";
  const beats = direction === "OVER" ? total > target : total < target;
  return beats ? "BEAT" : "FAIL";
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

const freshTally = (lives: number): OversTally => ({
  kernel: foldVisitPoints([], VISIT_TOTAL_RULES),
  lives,
  target: null,
  highest: 0,
  last: null,
  revivals: 0,
  outRound: null,
});

/** Applies one closed visit to its thrower: a fail costs a life, and the total becomes the target either way. */
function judgeTally(
  tally: OversTally,
  direction: OversV2Snapshot["direction"],
): void {
  const total = tally.kernel.lastVisitTotal ?? 0;
  tally.last = judgeOversVisit(tally.target, total, direction);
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
  config: OversEngineConfig,
): OversState {
  const { lives, direction } = oversRulesOf(config);
  const tallies = new Map(
    config.seats.map((seat) => [seat.participantRef, freshTally(lives)]),
  );
  let round = config.seats.map((seat) => seat.participantRef);
  let roundNumber = 1;
  let thrown = 0;
  const outOrder: string[] = [];
  for (const turn of facts.turns) {
    const tally = tallies.get(turn.participantRef);
    if (!tally) continue;
    if (!stepClosesVisit(tally, turn, VISIT_TOTAL_RULES)) continue;
    judgeTally(tally, direction);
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
      ...visitTotalSeatFields(tally.kernel),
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
 * Overs' rules for the dart engine shell over one `SHARED` stage
 * (`overs.md`): a visit is three board darts or one keypad total, judged
 * against the thrower's own last visit; rounds skip seats that are out.
 */
const oversSpec = keypadVisitRaceSpec<OversEngineConfig, OversState>({
  rulesetVersionKey: "OVERS_V1",
  rulesetVersionKeys: ["OVERS_V2"],
  fold: foldOversState,
  maxVisit: OVERS_MAX_VISIT,
});

/** Overs engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class OversEngine extends dartGameEngineClass(oversSpec) {}

export const oversEngineFactory = dartGameEngineFactory(oversSpec, OversEngine);

registerEngineFactory(oversEngineFactory);
registerLaterVersions(oversSpec, OversEngine);
