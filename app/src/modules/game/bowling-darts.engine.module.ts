import type { BowlingDartsSnapshot, Seated } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { endedRefusal } from "./turn-log.module";
import {
  foldPlayoffGame,
  foldVisitPoints,
  playoffStanding,
} from "./visit-points-kernel.module";
import type { DartGameSpec } from "./interfaces";
import type {
  PlayoffStanding,
  BowlingDartsSeatState,
  BowlingDartsState,
  BowlingFrame,
  DartFact,
  DartZoneKey,
  EngineFacts,
  TurnFact,
} from "./types";

/** The frames a game plays before any tie-break frame (`bowling-darts.md` §Config & presets). */
export const BOWLING_DARTS_FRAMES = 10;

const PINS = 10;

/** The most darts a frame takes: the tenth, after a strike or spare. */
const MAX_FRAME_DARTS = 3;

const GAME_ENDED = endedRefusal("game has ended");

type PinDart = Pick<DartFact, "hitTargetNumber" | "hitZoneKey">;

/** Regular frames 1-9, the tenth frame (fresh racks after a strike or spare), or a tie-break frame (as 1-9, no bonus). */
type FrameKind = "REGULAR" | "TENTH" | "TIE_BREAK";

const PIN_VALUES: Partial<Record<DartZoneKey, number>> = {
  TREBLE: 10,
  DOUBLE: 9,
  INNER_SINGLE: 7,
  OUTER_SINGLE: 3,
};

const SINGLE_BANDS = new Set<DartZoneKey>(["INNER_SINGLE", "OUTER_SINGLE"]);

/** A dart's pins before the rack rules (`bowling-darts.md` §Pin values): its zone of the alley number, anything else a gutter (0). */
export function bowlingPins(dart: PinDart, alley: number): number {
  if (dart.hitTargetNumber !== alley) return 0;
  return PIN_VALUES[dart.hitZoneKey] ?? 0;
}

/** One frame's darts walked through its racks: the pins each dart counted, its marks, whether the frame is over and the pins still standing. */
type FrameWalk = {
  pins: number[];
  marks: string[];
  done: boolean;
  standing: number;
};

const markOf = (counted: number, cleared: boolean, first: boolean) => {
  if (cleared) return first ? "X" : "/";
  return counted === 0 ? "-" : String(counted);
};

/**
 * Walks one frame's darts (`bowling-darts.md` §Rack and frame, §Same single
 * segment, §Tenth frame): a rack's first dart counts its pins and a treble
 * is a strike; its second is banned (0) in the first's single band, else
 * capped at the pins still standing. A strike or spare in the tenth frame
 * sets a fresh rack; every other frame ends with its rack.
 */
export function walkBowlingFrame(
  darts: readonly PinDart[],
  kind: FrameKind,
  alley: number,
): FrameWalk {
  const walk: FrameWalk = { pins: [], marks: [], done: false, standing: PINS };
  let first: PinDart | null = null;
  for (const dart of darts) {
    const raw = bowlingPins(dart, alley);
    const banned =
      first !== null &&
      SINGLE_BANDS.has(dart.hitZoneKey) &&
      bowlingPins(first, alley) > 0 &&
      first.hitZoneKey === dart.hitZoneKey;
    const counted = banned ? 0 : Math.min(raw, walk.standing);
    walk.standing -= counted;
    const cleared = walk.standing === 0;
    walk.pins.push(counted);
    walk.marks.push(markOf(counted, cleared, first === null));
    const rackOver: boolean = cleared || first !== null;
    first = rackOver ? null : dart;
    if (rackOver) walk.standing = PINS;
    walk.done =
      kind === "TENTH"
        ? walk.pins.length === MAX_FRAME_DARTS || (rackOver && !cleared)
        : rackOver;
  }
  return walk;
}

/** Frame `index` (zero-based): 1-9 regular, the tenth, then tie-break frames. */
export function bowlingFrameKind(index: number): FrameKind {
  if (index < BOWLING_DARTS_FRAMES - 1) return "REGULAR";
  return index === BOWLING_DARTS_FRAMES - 1 ? "TENTH" : "TIE_BREAK";
}

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

/**
 * The score of each regular frame from its counted pins (`bowling-darts.md`
 * §Scoring): an open frame its pins, a strike 10 plus the seat's next two
 * counted darts, a spare 10 plus the next one, the tenth its pins; `null`
 * while a bonus dart is unthrown. `running` adds every bonus dart thrown so
 * far, so it grows dart by dart.
 */
export function scoreBowlingFrames(framePins: readonly (readonly number[])[]): {
  scores: (number | null)[];
  running: number;
} {
  const regular = framePins.slice(0, BOWLING_DARTS_FRAMES);
  let running = 0;
  const scores = regular.map((pins, index) => {
    const later = regular.slice(index + 1).flat();
    const bonusDarts =
      index === BOWLING_DARTS_FRAMES - 1 || sum(pins) < PINS
        ? 0
        : 3 - pins.length;
    const bonus = later.slice(0, bonusDarts);
    running += sum(pins) + sum(bonus);
    return bonus.length === bonusDarts ? sum(pins) + sum(bonus) : null;
  });
  return { scores, running };
}

/**
 * One seat's turns through the Visit points kernel: a turn is a frame, and
 * its points are what it adds to the running total (its pins and the bonus
 * it pays earlier strikes and spares); tie-break frames add nothing.
 */
function foldBowlingDartsSeat(
  turns: readonly TurnFact[],
  alley: number,
): Omit<BowlingDartsSeatState, "participantRef" | "sideKey"> {
  const walks = turns.map((turn, index) =>
    walkBowlingFrame(turn.darts, bowlingFrameKind(index), alley),
  );
  const running = walks.map(
    (_, index) =>
      scoreBowlingFrames(walks.slice(0, index + 1).map((walk) => walk.pins))
        .running,
  );
  const kernel = foldVisitPoints(turns, {
    dartsPerVisit: MAX_FRAME_DARTS,
    visitPoints: (_darts, index) =>
      bowlingFrameKind(index) === "TIE_BREAK"
        ? 0
        : running[index] - (running[index - 1] ?? 0),
  });
  const closed = walks.slice(0, kernel.visits);
  const { scores } = scoreBowlingFrames(closed.map((walk) => walk.pins));
  const frames: BowlingFrame[] = closed
    .slice(0, BOWLING_DARTS_FRAMES)
    .map((walk, index) => ({
      pins: walk.pins,
      marks: walk.marks,
      score: scores[index],
    }));
  const open = kernel.dartsInVisit > 0 ? walks.at(-1)! : null;
  return {
    total: kernel.points,
    frames,
    tieBreaks: closed.slice(BOWLING_DARTS_FRAMES).map((walk) => sum(walk.pins)),
    visits: kernel.visits,
    dartsInVisit: kernel.dartsInVisit,
    frame: kernel.visits + 1,
    standing: open?.standing ?? PINS,
  };
}

/** The standing over every seat: highest total after ten frames, ties thrown off in tie-break frames by pins. */
export function bowlingStanding(
  seats: readonly Pick<
    BowlingDartsSeatState,
    "visits" | "frames" | "tieBreaks"
  >[],
): PlayoffStanding {
  return playoffStanding(
    {
      visits: seats.map((seat) => seat.visits),
      totals: seats.map(
        (seat) =>
          scoreBowlingFrames(seat.frames.map((frame) => frame.pins)).running,
      ),
      playoff: (seat, round) => seats[seat].tieBreaks[round],
    },
    BOWLING_DARTS_FRAMES,
    "HIGHEST",
  );
}

/**
 * Folds the whole fact log into Bowling Darts' state: each seat's own
 * frames, independent of the others, then the standing over every seat.
 */
export function foldBowlingDartsState(
  facts: EngineFacts,
  config: Seated<BowlingDartsSnapshot>,
): BowlingDartsState {
  return foldPlayoffGame<BowlingDartsSeatState>(
    facts,
    config.seats,
    (turns) => foldBowlingDartsSeat(turns, config.alleyNumber),
    bowlingStanding,
    BOWLING_DARTS_FRAMES,
  );
}

const isLive = (state: BowlingDartsState): boolean =>
  state.status === "IN_PROGRESS";

const seatOf = (state: BowlingDartsState, participantRef: string) =>
  state.seats.find((seat) => seat.participantRef === participantRef)!;

/**
 * Bowling Darts' rules for the dart engine shell, one `PER_SEAT` stage per
 * seat (`bowling-darts.md`): a turn is a frame of one to three darts,
 * entered on the visual board only, and ends as its racks dictate.
 */
const bowlingDartsSpec: DartGameSpec<
  Seated<BowlingDartsSnapshot>,
  BowlingDartsState
> = {
  rulesetVersionKey: "BOWLING_DARTS_V1",
  stageOwnership: "PER_SEAT",
  coordinateCapture: true,
  liveTotal: true,
  fold: foldBowlingDartsState,
  refusal: (state) => (isLive(state) ? null : GAME_ENDED),
  isVisitOpen: (turn, state, config) =>
    isLive(state) &&
    turn.completedAt === null &&
    !walkBowlingFrame(
      turn.darts,
      bowlingFrameKind(seatOf(state, turn.participantRef).visits),
      config.alleyNumber,
    ).done,
  wouldComplete: (state, input, config, open) => {
    if (!isLive(state)) return false;
    const seat = seatOf(state, state.activeParticipantRef);
    const kind = bowlingFrameKind(seat.visits);
    const walk = walkBowlingFrame(
      [...(open?.darts ?? []), input],
      kind,
      config.alleyNumber,
    );
    if (!walk.done) return false;
    const seats = state.seats.map((other) => {
      if (other !== seat) return other;
      const closed = { pins: walk.pins, marks: walk.marks, score: null };
      return {
        visits: other.visits + 1,
        frames: kind === "TIE_BREAK" ? other.frames : [...other.frames, closed],
        tieBreaks:
          kind === "TIE_BREAK"
            ? [...other.tieBreaks, sum(walk.pins)]
            : other.tieBreaks,
      };
    });
    return bowlingStanding(seats).status === "COMPLETE";
  },
};

/** Bowling Darts engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class BowlingDartsEngine extends dartGameEngineClass(bowlingDartsSpec) {}

export const bowlingDartsEngineFactory = dartGameEngineFactory(
  bowlingDartsSpec,
  BowlingDartsEngine,
);

registerEngineFactory(bowlingDartsEngineFactory);
