import { resolveCheckoutAttempt } from "./checkout-bust.module";
import { checkoutPathWithin } from "./checkout-path.module";
import type { DartZoneKey, X01InRule, X01OutRule, X01Rules } from "./types";

/** The in and out rule a 501 session plays. A config that names no rule plays the standard one. */
export function x01RulesOf(config: {
  checkIn?: X01InRule;
  checkOut?: X01OutRule;
}): X01Rules {
  return {
    inRule: config.checkIn ?? "STRAIGHT_IN",
    outRule: config.checkOut ?? "DOUBLE_OUT",
  };
}

/**
 * The points a visit counts for: the darts from the opening dart on, and 0
 * when none opened. Straight in counts every dart, and so does a seat that is
 * already open.
 */
export function countedFromOpening(
  darts: readonly { score: number; hitZoneKey: string }[],
  inRule: X01InRule,
): number {
  return dartsFromOpening(darts, inRule).reduce(
    (sum, dart) => sum + dart.score,
    0,
  );
}

/** A closed seat's darts from the opening dart on; empty when none opened. */
export function dartsFromOpening<TDart extends { hitZoneKey: string }>(
  darts: readonly TDart[],
  inRule: X01InRule,
): readonly TDart[] {
  const opening = darts.findIndex((dart) =>
    opensLeg(inRule, dart.hitZoneKey as DartZoneKey),
  );
  return opening === -1 ? [] : darts.slice(opening);
}

type RouteDart = { label: string; value: number; zoneKey: DartZoneKey };

const NUMBERS = Array.from({ length: 20 }, (_, index) => index + 1);

/** Every scoring dart, highest value first; at equal value a single precedes a double, a double a treble. */
const SCORING_DARTS: readonly RouteDart[] = [
  ...NUMBERS.map((n) => ({ label: `${n}`, value: n, zoneKey: "SINGLE" })),
  { label: "25", value: 25, zoneKey: "OUTER_BULL" },
  ...NUMBERS.map((n) => ({ label: `D${n}`, value: 2 * n, zoneKey: "DOUBLE" })),
  { label: "BULL", value: 50, zoneKey: "INNER_BULL" },
  ...NUMBERS.map((n) => ({ label: `T${n}`, value: 3 * n, zoneKey: "TREBLE" })),
].sort((a, b) => b.value - a.value) as RouteDart[];

function isDouble(zoneKey: DartZoneKey): boolean {
  return zoneKey === "DOUBLE" || zoneKey === "INNER_BULL";
}

/** Whether a dart in `zoneKey` opens a leg. The outer bull never does under double or master in. */
export function opensLeg(inRule: X01InRule, zoneKey: DartZoneKey): boolean {
  if (inRule === "STRAIGHT_IN") return true;
  return isDouble(zoneKey) || (inRule === "MASTER_IN" && zoneKey === "TREBLE");
}

/** Whether a dart in `zoneKey` may take the score to zero. */
export function finishesLeg(
  outRule: X01OutRule,
  zoneKey: DartZoneKey,
): boolean {
  if (outRule === "STRAIGHT_OUT") return true;
  return (
    isDouble(zoneKey) || (outRule === "MASTER_OUT" && zoneKey === "TREBLE")
  );
}

/**
 * The bust and checkout rule per out rule. Double and master out share
 * `resolveCheckoutAttempt`: neither can finish a rest of 1. Under straight out
 * a rest of 1 is playable and every dart that reaches zero wins.
 */
export function resolveX01Attempt(
  remainingBefore: number,
  scored: number,
  finishedLegally: boolean,
  outRule: X01OutRule,
): { remainingAfter: number; checkedOut: boolean; busted: boolean } {
  if (outRule !== "STRAIGHT_OUT")
    return resolveCheckoutAttempt(remainingBefore, scored, finishedLegally);
  const remainingAfter = remainingBefore - scored;
  return {
    remainingAfter,
    checkedOut: remainingAfter === 0,
    busted: remainingAfter < 0,
  };
}

/** Whether up to `darts` darts can score exactly `total`. */
function canScore(total: number, darts: number): boolean {
  if (total === 0) return true;
  if (total < 0 || darts === 0) return false;
  return SCORING_DARTS.some((dart) => canScore(total - dart.value, darts - 1));
}

/**
 * Whether a closed seat's visit total is possible: 0 when it stayed closed,
 * else a qualifying dart followed by at most 2 more.
 */
export function canOpenWith(total: number, inRule: X01InRule): boolean {
  if (total === 0 || inRule === "STRAIGHT_IN") return true;
  return SCORING_DARTS.some(
    (dart) => opensLeg(inRule, dart.zoneKey) && canScore(total - dart.value, 2),
  );
}

function canFinishFrom(
  remaining: number,
  outRule: X01OutRule,
  darts: number,
): boolean {
  if (remaining <= 0 || darts <= 0) return false;
  return SCORING_DARTS.some(
    (dart) =>
      (dart.value === remaining && finishesLeg(outRule, dart.zoneKey)) ||
      canFinishFrom(remaining - dart.value, outRule, darts - 1),
  );
}

/**
 * Whether `remaining` can be finished within `maxDarts` when the first
 * counting dart must satisfy `inRule`. An open seat passes `STRAIGHT_IN`. One
 * dart may open and finish the leg.
 */
export function canFinishVisit(
  remaining: number,
  inRule: X01InRule,
  outRule: X01OutRule,
  maxDarts: number,
): boolean {
  return SCORING_DARTS.some(
    (dart) =>
      opensLeg(inRule, dart.zoneKey) &&
      ((dart.value === remaining && finishesLeg(outRule, dart.zoneKey)) ||
        canFinishFrom(remaining - dart.value, outRule, maxDarts - 1)),
  );
}

/**
 * The fewest darts that can finish `remaining` when the first counting dart
 * must satisfy `inRule`, or null when `maxDarts` are not enough.
 */
export function fewestFinishDarts(
  remaining: number,
  inRule: X01InRule,
  outRule: X01OutRule,
  maxDarts: number,
): number | null {
  for (let darts = 1; darts <= maxDarts; darts += 1) {
    if (canFinishVisit(remaining, inRule, outRule, darts)) return darts;
  }
  return null;
}

/**
 * The dart to open a leg of `remaining` with: the highest double (or treble,
 * under master in) that finishes legally or leaves a playable rest. Null under
 * straight in, where every dart opens. The bull is left out: it is the
 * smallest double to aim at.
 */
export function x01OpeningDart(
  remaining: number,
  { inRule, outRule }: X01Rules,
): { targetNumber: number; zoneKey: "DOUBLE" | "TREBLE" } | null {
  if (inRule === "STRAIGHT_IN") return null;
  const lowestRest = outRule === "STRAIGHT_OUT" ? 1 : 2;
  const opening = SCORING_DARTS.find(
    ({ value, zoneKey }) =>
      zoneKey !== "INNER_BULL" &&
      opensLeg(inRule, zoneKey) &&
      (remaining - value >= lowestRest ||
        (value === remaining && finishesLeg(outRule, zoneKey))),
  );
  if (!opening) return null;
  const zoneKey = opening.zoneKey === "TREBLE" ? "TREBLE" : "DOUBLE";
  return {
    targetNumber: opening.value / (zoneKey === "TREBLE" ? 3 : 2),
    zoneKey,
  };
}

function routeOfLength(
  remaining: number,
  darts: number,
  outRule: X01OutRule,
): string[] | null {
  if (darts === 1) {
    const last = SCORING_DARTS.find(
      (dart) => dart.value === remaining && finishesLeg(outRule, dart.zoneKey),
    );
    return last ? [last.label] : null;
  }
  for (const dart of SCORING_DARTS) {
    if (dart.value >= remaining) continue;
    const rest = routeOfLength(remaining - dart.value, darts - 1, outRule);
    if (rest) return [dart.label, ...rest];
  }
  return null;
}

/**
 * The finish route to show, or null when none fits `dartsLeft`. Double out
 * reads the taught chart. The other rules take the fewest darts, highest
 * score first.
 */
export function x01Route(
  remaining: number,
  dartsLeft: number,
  outRule: X01OutRule,
): readonly string[] | null {
  if (outRule === "DOUBLE_OUT") return checkoutPathWithin(remaining, dartsLeft);
  for (let darts = 1; darts <= Math.min(dartsLeft, 3); darts += 1) {
    const route = routeOfLength(remaining, darts, outRule);
    if (route) return route;
  }
  return null;
}
