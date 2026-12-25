import type {
  BoardTarget,
  ClockDirection,
  DartObservation,
  DartZoneKey,
  TrackTarget,
  ZoneTarget,
} from "./types";

export const BULL_TARGET_NUMBER = 25;

/** The numbers 1..20 clockwise round the board, from 20. */
export const BOARD_ORDER: readonly number[] = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];

const DOUBLES_PATH: readonly BoardTarget[] = [
  ...Array.from({ length: 20 }, (_, i): BoardTarget => ({
    kind: "DOUBLE",
    number: i + 1,
  })),
  { kind: "BULL" },
];

const NUMBERS_PATH: readonly BoardTarget[] = [
  ...Array.from({ length: 20 }, (_, i): BoardTarget => ({
    kind: "NUMBER",
    number: i + 1,
  })),
  { kind: "BULL" },
];

/**
 * Builds a path from an explicit order array of 1..20 and
 * `BULL_TARGET_NUMBER`: a permutation when a session's `target_order` config
 * differs from the default ascending order (Singles/Doubles Training's
 * High→Low and Random order modes), or a Car Rally course, which may repeat
 * numbers.
 */
function pathFromOrder(
  order: readonly number[],
  kind: "NUMBER" | "DOUBLE" | "TREBLE",
): readonly BoardTarget[] {
  return order.map((n): BoardTarget =>
    n === BULL_TARGET_NUMBER ? { kind: "BULL" } : { kind, number: n },
  );
}

export function doublesPath(order?: readonly number[]): readonly BoardTarget[] {
  return order ? pathFromOrder(order, "DOUBLE") : DOUBLES_PATH;
}

export function numbersPath(order?: readonly number[]): readonly BoardTarget[] {
  return order ? pathFromOrder(order, "NUMBER") : NUMBERS_PATH;
}

/** The treble of each number in `order`, BULL for the bull. */
export function treblesPath(order: readonly number[]): readonly BoardTarget[] {
  return pathFromOrder(order, "TREBLE");
}

const CLOCK_ORDERS: Record<ClockDirection, readonly number[]> = {
  LOW_TO_HIGH: Array.from({ length: 20 }, (_, i) => i + 1),
  HIGH_TO_LOW: Array.from({ length: 20 }, (_, i) => 20 - i),
  CLOCKWISE: BOARD_ORDER,
  COUNTER_CLOCKWISE: [BOARD_ORDER[0], ...BOARD_ORDER.slice(1).reverse()],
};

/**
 * Around the Clock's order array: 1..20, 20..1, or round the board from 20
 * in either sense, optionally odds before evens in that order, BULL always
 * last.
 */
export function clockPath(
  direction: ClockDirection,
  oddsFirst: boolean,
): readonly number[] {
  const numbers = CLOCK_ORDERS[direction];
  const ordered = oddsFirst
    ? [
        ...numbers.filter((n) => n % 2 === 1),
        ...numbers.filter((n) => n % 2 === 0),
      ]
    : numbers;
  return [...ordered, BULL_TARGET_NUMBER];
}

export function targetAt<TTarget extends TrackTarget = BoardTarget>(
  path: readonly TTarget[],
  index: number,
): TTarget {
  const target = path[index];
  if (!target) throw new Error(`No target at index ${index}`);
  return target;
}

const RING_PREFIX: Record<"SINGLE" | "DOUBLE" | "TREBLE", string> = {
  SINGLE: "S",
  DOUBLE: "D",
  TREBLE: "T",
};

const RING_ZONES: Record<
  "SINGLE" | "DOUBLE" | "TREBLE",
  readonly DartZoneKey[]
> = {
  SINGLE: ["SINGLE", "INNER_SINGLE", "OUTER_SINGLE"],
  DOUBLE: ["DOUBLE"],
  TREBLE: ["TREBLE"],
};

const ZONE_LABEL: Record<ZoneTarget["kind"], string> = {
  ANY_DOUBLE: "Any double",
  ANY_TREBLE: "Any treble",
  OUTER_BULL: "Outer bull",
};

/** Whether `target` is a zone rather than one bed of the board. */
export function isZoneTarget(target: TrackTarget): target is ZoneTarget {
  return target.kind in ZONE_LABEL;
}

/** A path target's display label: `BULL`, `D16` for a double, `T20` for a treble, `S3` for a single alone, `Any double`/`Any treble`/`Outer bull` for a zone, the bare number otherwise. */
export function boardTargetLabel(target: TrackTarget): string {
  if (isZoneTarget(target)) return ZONE_LABEL[target.kind];
  if (target.kind === "BULL") return "BULL";
  if (target.kind === "NUMBER") return String(target.number);
  return `${RING_PREFIX[target.kind]}${target.number}`;
}

export function boardScore(
  targetNumber: number | null,
  zone: DartZoneKey,
): number {
  if (zone === "MISS") return 0;
  if (zone === "OUTER_BULL") return 25;
  if (zone === "INNER_BULL") return 50;
  if (targetNumber === null) return 0;
  if (zone === "DOUBLE") return targetNumber * 2;
  if (zone === "TREBLE") return targetNumber * 3;
  return targetNumber;
}

/** Whether a dart landed in either bull, outer (25) or inner (50). */
export function isEitherBull(
  dart: Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">,
): boolean {
  return (
    dart.hitTargetNumber === BULL_TARGET_NUMBER &&
    (dart.hitZoneKey === "OUTER_BULL" || dart.hitZoneKey === "INNER_BULL")
  );
}

/**
 * Whether a dart hits `target`: the bullseye for BULL; any ring for a
 * NUMBER; the named ring for DOUBLE/TREBLE, either one for SINGLE; any double or the bullseye for
 * ANY_DOUBLE; any treble for ANY_TREBLE; the outer bull alone for OUTER_BULL.
 */
export function isHitOn(
  target: TrackTarget,
  observation: DartObservation,
): boolean {
  if (target.kind === "ANY_DOUBLE")
    return (
      observation.hitZoneKey === "DOUBLE" ||
      observation.hitZoneKey === "INNER_BULL"
    );
  if (target.kind === "ANY_TREBLE") return observation.hitZoneKey === "TREBLE";
  if (target.kind === "OUTER_BULL")
    return observation.hitZoneKey === "OUTER_BULL";
  if (target.kind === "BULL") {
    return (
      observation.hitTargetNumber === BULL_TARGET_NUMBER &&
      observation.hitZoneKey === "INNER_BULL"
    );
  }
  if (observation.hitTargetNumber !== target.number) return false;
  return target.kind === "NUMBER"
    ? observation.hitZoneKey !== "MISS"
    : RING_ZONES[target.kind].includes(observation.hitZoneKey);
}
