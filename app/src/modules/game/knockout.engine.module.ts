import type { KnockoutSnapshot, Seated } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import {
  foldVisitPoints,
  keypadVisitRaceSpec,
  stepClosesVisit,
  visitTotalSeatFields,
  VISIT_TOTAL_RULES,
} from "./visit-points-kernel.module";
import { activeSeatState } from "./seat-state.module";
import type {
  EngineFacts,
  KnockoutJudgement,
  KnockoutSeatState,
  KnockoutState,
  VisitPointsSeat,
} from "./types";

/** Strikes that put a seat out (`knockout.md` §Config & presets). */
export const KNOCKOUT_STRIKES = 3;

/** The highest total one three-dart visit can score. */
const KNOCKOUT_MAX_VISIT = 180;

/**
 * One closed visit against the shared target (`knockout.md` §Opening visit,
 * §Each later visit): with no target yet it only sets one (`OPEN`); a total
 * equal to or above it survives (`SURVIVE`); below it is a `STRIKE`.
 */
export function judgeKnockoutVisit(
  target: number | null,
  total: number,
): KnockoutJudgement {
  if (target === null) return "OPEN";
  return total >= target ? "SURVIVE" : "STRIKE";
}

/**
 * Whether a visit of `total` by the active seat ends the game: only a third
 * strike that leaves exactly one seat in can.
 */
export function knockoutVisitEndsGame(
  state: KnockoutState,
  total: number,
): boolean {
  if (state.status !== "IN_PROGRESS") return false;
  const thrower = activeSeatState(state);
  if (judgeKnockoutVisit(state.target, total) !== "STRIKE") return false;
  if (thrower.strikes + 1 < KNOCKOUT_STRIKES) return false;
  return state.seats.filter((seat) => !seat.out).length === 2;
}

type KnockoutTally = {
  kernel: VisitPointsSeat;
  strikes: number;
  highest: number;
  last: KnockoutJudgement | null;
};

const freshTally = (): KnockoutTally => ({
  kernel: foldVisitPoints([], VISIT_TOTAL_RULES),
  strikes: 0,
  highest: 0,
  last: null,
});

/** The next seat still in after `from` in seat order, and whether the walk wrapped to a new round. */
function nextSeat(
  order: readonly string[],
  from: string,
  isIn: (ref: string) => boolean,
): { ref: string; wrapped: boolean } {
  const start = order.indexOf(from);
  for (let step = 1; step <= order.length; step += 1) {
    const index = (start + step) % order.length;
    if (isIn(order[index]!)) {
      return { ref: order[index]!, wrapped: start + step >= order.length };
    }
  }
  return { ref: from, wrapped: false };
}

/** Judges a tally's just-closed visit against the target; returns the target after it. */
function judgeClosedVisit(tally: KnockoutTally, target: number | null) {
  const total = tally.kernel.lastVisitTotal ?? 0;
  tally.last = judgeKnockoutVisit(target, total);
  tally.highest = Math.max(tally.highest, total);
  if (tally.last !== "STRIKE") return total;
  tally.strikes += 1;
  return target;
}

/** One seat's state from its tally; a seat out finishes in reverse order of going out. */
function knockoutSeat(
  seat: Seated<KnockoutSnapshot>["seats"][number],
  tally: KnockoutTally,
  order: readonly string[],
  outOrder: readonly string[],
): KnockoutSeatState {
  const outIndex = outOrder.indexOf(seat.participantRef);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    ...visitTotalSeatFields(tally.kernel),
    lastVisitTotal: tally.kernel.lastVisitTotal,
    strikes: tally.strikes,
    highest: tally.highest,
    last: tally.last,
    out: outIndex >= 0,
    outPlace: outIndex >= 0 ? order.length - outIndex : null,
  };
}

/**
 * Folds the whole fact log into Knockout's state on one `SHARED` stage:
 * every turn in write order through its thrower's Visit points seat, each
 * closed visit judged against the shared target. A survivor's total becomes
 * the target; a strike leaves it; the third strike puts the seat out. Play
 * passes to the next seat still in; one seat left wins.
 */
export function foldKnockoutState(
  facts: EngineFacts,
  config: Seated<KnockoutSnapshot>,
): KnockoutState {
  const order = config.seats.map((seat) => seat.participantRef);
  const tallies = new Map(order.map((ref) => [ref, freshTally()]));
  const outOrder: string[] = [];
  const isIn = (ref: string) => !outOrder.includes(ref);
  let target: number | null = null;
  let active = order[0]!;
  let round = 1;
  for (const turn of facts.turns) {
    const tally = tallies.get(turn.participantRef);
    if (!tally) continue;
    if (!stepClosesVisit(tally, turn, VISIT_TOTAL_RULES)) continue;
    target = judgeClosedVisit(tally, target);
    if (tally.strikes >= KNOCKOUT_STRIKES) outOrder.push(turn.participantRef);
    const next = nextSeat(order, turn.participantRef, isIn);
    active = next.ref;
    if (next.wrapped) round += 1;
  }
  const open = facts.turns.at(-1)?.completedAt === null;
  if (open) active = facts.turns.at(-1)!.participantRef;
  const seats = config.seats.map((seat) =>
    knockoutSeat(seat, tallies.get(seat.participantRef)!, order, outOrder),
  );
  const standing = seats.filter((seat) => !seat.out);
  const winner = standing.length === 1 ? standing[0]! : null;
  return {
    activeParticipantRef: winner?.participantRef ?? active,
    status: winner ? "COMPLETE" : "IN_PROGRESS",
    winningSideKey: winner?.sideKey ?? null,
    target,
    round,
    outOrder,
    seats,
  };
}

/**
 * Knockout's rules for the dart engine shell over one `SHARED` stage
 * (`knockout.md`): a visit is three board darts or one keypad total, judged
 * against the target the last survivor set; turns skip seats that are out.
 */
const knockoutSpec = keypadVisitRaceSpec({
  rulesetVersionKey: "KNOCKOUT_V1",
  fold: foldKnockoutState,
  maxVisit: KNOCKOUT_MAX_VISIT,
  visitEndsGame: knockoutVisitEndsGame,
});

/** Knockout engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class KnockoutEngine extends dartGameEngineClass(knockoutSpec) {}

export const knockoutEngineFactory = dartGameEngineFactory(
  knockoutSpec,
  KnockoutEngine,
);

registerEngineFactory(knockoutEngineFactory);
