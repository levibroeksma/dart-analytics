import type { GolfDartsSnapshot, Seated } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { endedRefusal } from "./turn-log.module";
import { foldVisitPoints } from "./visit-points-kernel.module";
import { activeSeat } from "./seat-rota.module";
import { completedByIndex } from "./seat-state.module";
import type { DartGameSpec, DartGameVisitActions } from "./interfaces";
import type {
  DartFact,
  DartObservation,
  EngineFacts,
  GolfDartsAction,
  GolfDartsSeatState,
  GolfDartsState,
  TurnFact,
} from "./types";

/** The holes a V1 round plays (`golf-darts.md` §Config & presets). */
export const GOLF_DARTS_HOLES = 9;

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

const STOP_REFUSED = "Throw a dart before stopping";

type CountingDart = Pick<DartFact, "hitTargetNumber" | "hitZoneKey">;

/** The number hole `visitIndex` (zero-based) plays: holes 1 to `holes`, then hole 1 for every playoff visit. */
export function golfHoleOf(visitIndex: number, holes: number): number {
  return visitIndex < holes ? visitIndex + 1 : 1;
}

/**
 * The strokes a counting dart scores on `hole` (`golf-darts.md` §Strokes):
 * double 1, treble 2, single 3 of the hole's number; any other number or
 * the bull 4; off the scoring area 5.
 */
export function golfStrokes(dart: CountingDart, hole: number): number {
  if (dart.hitTargetNumber === null || dart.hitZoneKey === "MISS") return 5;
  if (dart.hitTargetNumber !== hole) return 4;
  if (dart.hitZoneKey === "DOUBLE") return 1;
  if (dart.hitZoneKey === "TREBLE") return 2;
  return 3;
}

/** Where a game stands: its status and winner, and the visits each seat throws before it is done for now. */
type GolfStanding = {
  status: "IN_PROGRESS" | "COMPLETE";
  winner: number | null;
  needs: number[];
};

/** The tied seat with the single lowest count on visit `visitIndex`, or null when two or more share it. */
function playoffWinner(
  holeStrokes: readonly (readonly number[])[],
  tied: readonly number[],
  visitIndex: number,
): number | null {
  const low = Math.min(...tied.map((seat) => holeStrokes[seat][visitIndex]));
  const lowest = tied.filter((seat) => holeStrokes[seat][visitIndex] === low);
  return lowest.length === 1 ? lowest[0] : null;
}

/**
 * The standing from each seat's closed holes in throwing order
 * (`golf-darts.md` §Ends when, §Tie playoff): once every seat has played
 * `holes`, the single lowest total wins; seats level on it replay hole 1,
 * a round at a time, until one posts the single lowest count.
 */
export function golfStanding(
  holeStrokes: readonly (readonly number[])[],
  holes: number,
): GolfStanding {
  const regular = holeStrokes.map(() => holes);
  if (holeStrokes.some((played) => played.length < holes))
    return { status: "IN_PROGRESS", winner: null, needs: regular };
  const totals = holeStrokes.map((played) =>
    played.slice(0, holes).reduce((sum, strokes) => sum + strokes, 0),
  );
  const low = Math.min(...totals);
  const tied = totals.flatMap((total, seat) => (total === low ? [seat] : []));
  if (tied.length === 1)
    return { status: "COMPLETE", winner: tied[0], needs: regular };
  for (let visitIndex = holes; ; visitIndex += 1) {
    if (tied.some((seat) => holeStrokes[seat].length <= visitIndex)) {
      const needs = regular.map((count, seat) =>
        tied.includes(seat) ? visitIndex + 1 : count,
      );
      return { status: "IN_PROGRESS", winner: null, needs };
    }
    const winner = playoffWinner(holeStrokes, tied, visitIndex);
    if (winner !== null) return { status: "COMPLETE", winner, needs: regular };
  }
}

/**
 * One seat's turns through the Visit points kernel: a visit closes at three
 * darts or when the seat stops, and its points are the strokes of its last
 * dart on that visit's hole.
 */
function foldGolfDartsSeat(
  turns: readonly TurnFact[],
  holes: number,
): Omit<GolfDartsSeatState, "participantRef" | "sideKey"> {
  const strokesOf = (darts: readonly DartFact[], visitIndex: number) =>
    golfStrokes(darts.at(-1)!, golfHoleOf(visitIndex, holes));
  const kernel = foldVisitPoints(turns, {
    dartsPerVisit: DARTS_PER_VISIT,
    visitPoints: strokesOf,
  });
  const closed = turns.slice(0, kernel.visits);
  const holeStrokes = closed.map((turn, index) => strokesOf(turn.darts, index));
  const open = kernel.dartsInVisit > 0 ? turns.at(-1)! : null;
  return {
    strokes: holeStrokes.slice(0, holes).reduce((sum, n) => sum + n, 0),
    holeStrokes,
    visits: kernel.visits,
    dartsInVisit: kernel.dartsInVisit,
    hole: golfHoleOf(kernel.visits, holes),
    counting: open ? strokesOf(open.darts, kernel.visits) : null,
  };
}

/**
 * Folds the whole fact log into Golf Darts' state: each seat's own turns,
 * independent of the others, then the standing over every seat's holes.
 */
export function foldGolfDartsState(
  facts: EngineFacts,
  config: Seated<GolfDartsSnapshot>,
): GolfDartsState {
  const seats: GolfDartsSeatState[] = config.seats.map((seat) => ({
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    ...foldGolfDartsSeat(
      facts.turns.filter((turn) => turn.participantRef === seat.participantRef),
      config.holes,
    ),
  }));
  const standing = golfStanding(
    seats.map((seat) => seat.holeStrokes),
    config.holes,
  );
  const active = activeSeat(
    facts,
    config.seats,
    "PER_SEAT",
    completedByIndex(
      seats,
      seats.map((seat, index) => seat.visits >= standing.needs[index]),
    ),
  );
  return {
    activeParticipantRef: active.participantRef,
    status: standing.status,
    winningSideKey:
      standing.winner === null ? null : seats[standing.winner].sideKey,
    playoff: seats.some((seat) => seat.visits > config.holes),
    seats,
  };
}

const isLive = (state: GolfDartsState): boolean =>
  state.status === "IN_PROGRESS";

const isAction = (
  input: DartObservation | GolfDartsAction,
): input is GolfDartsAction => "kind" in input;

/** The active seat's open visit's darts after `input`, when `input` closes it; null when the visit stays open. */
function closingDarts(
  input: DartObservation | GolfDartsAction,
  open: TurnFact | null,
): readonly CountingDart[] | null {
  const darts: readonly CountingDart[] = open?.darts ?? [];
  if (isAction(input)) return darts.length > 0 ? darts : null;
  const after = [...darts, input];
  return after.length === DARTS_PER_VISIT ? after : null;
}

const visitActions: DartGameVisitActions<
  Seated<GolfDartsSnapshot>,
  GolfDartsState,
  GolfDartsAction
> = {
  isAction,
  refusal(state, _action, _config, open) {
    if (!isLive(state)) return GAME_ENDED;
    return (open?.darts.length ?? 0) > 0 ? null : STOP_REFUSED;
  },
  effect: () => "CLOSE_VISIT",
  closedByAction: (turn) => turn.darts.length < DARTS_PER_VISIT,
};

/**
 * Golf Darts' rules for the dart engine shell, one `PER_SEAT` stage per seat
 * (`golf-darts.md`): one to three darts a hole, the seat may stop after any
 * dart (`STOP`), and the last dart thrown decides the hole.
 */
const golfDartsSpec: DartGameSpec<
  Seated<GolfDartsSnapshot>,
  GolfDartsState,
  GolfDartsAction
> = {
  rulesetVersionKey: "GOLF_DARTS_V1",
  stageOwnership: "PER_SEAT",
  fold: foldGolfDartsState,
  refusal: (state) => (isLive(state) ? null : GAME_ENDED),
  isVisitOpen: (turn, state) =>
    isLive(state) &&
    turn.completedAt === null &&
    turn.darts.length < DARTS_PER_VISIT,
  wouldComplete: (state, input, config, open) => {
    if (!isLive(state)) return false;
    const darts = closingDarts(input, open);
    if (darts === null) return false;
    const holeStrokes = state.seats.map((seat) =>
      seat.participantRef === state.activeParticipantRef
        ? [
            ...seat.holeStrokes,
            golfStrokes(darts.at(-1)!, golfHoleOf(seat.visits, config.holes)),
          ]
        : seat.holeStrokes,
    );
    return golfStanding(holeStrokes, config.holes).status === "COMPLETE";
  },
  visitActions,
};

/** Golf Darts engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class GolfDartsEngine extends dartGameEngineClass(golfDartsSpec) {}

export const golfDartsEngineFactory = dartGameEngineFactory(
  golfDartsSpec,
  GolfDartsEngine,
);

registerEngineFactory(golfDartsEngineFactory);
