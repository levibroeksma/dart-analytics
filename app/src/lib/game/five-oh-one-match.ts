import {
  isSpeedFiveOhOne,
  marginFor,
  matchFormatOf,
  raceTarget,
} from "@modules/game/match-format.module";
import type { FiveOhOneAnySnapshot } from "@lib/types";
import type { FiveOhOneState } from "@modules/types";

/** Whether the sides still contest a win-by-two set: the leader is past the target, or at it with the runner-up within 1 or sudden death flagged. */
function isContested(state: FiveOhOneState, target: number): boolean {
  const legs = state.sides.map((side) => side.legsWon);
  const [leader = 0, runnerUp = 0] = legs.sort((a, b) => b - a);
  if (leader !== target) return leader > target;
  return state.suddenDeath || leader - runnerUp < 2;
}

/** One count per seat, in seat order (`2–1`); 0 for a side without one. */
function seatTally(
  seats: readonly { sideKey: string }[],
  won: Readonly<Record<string, number>>,
): string {
  return seats.map(({ sideKey }) => won[sideKey] ?? 0).join("–");
}

/**
 * Leg bars to draw: the leg target, or `cap + 1` when the margin applies to
 * this set and the sides are contesting it (leader past the target, or at it
 * with the runner-up within 1 or sudden death flagged). Speed 501 has no leg
 * target, so it draws 0 bars.
 */
export function legBarCount(
  config: FiveOhOneAnySnapshot,
  state: FiveOhOneState | null,
): number {
  if (isSpeedFiveOhOne(config)) return 0;
  const format = matchFormatOf(config);
  const target = raceTarget(format.legs);
  const margin = state && marginFor(format, state.decidingSet);
  return margin && isContested(state, target) ? margin.cap + 1 : target;
}

/** The folded state of a match played in sets; null without sets or before the state folds. */
function withSets(
  config: FiveOhOneAnySnapshot,
  state: FiveOhOneState | null,
): FiveOhOneState | null {
  return matchFormatOf(config).sets === null ? null : state;
}

/** Sets won per side in seat order (`"2–1"`); blank without sets. */
export function setScoreText(
  config: FiveOhOneAnySnapshot,
  state: FiveOhOneState | null,
  seats: readonly { sideKey: string }[],
): string {
  const match = withSets(config, state);
  if (!match) return "";
  const setsWon = match.sides.map((side) => [side.sideKey, side.setsWon]);
  return seatTally(seats, Object.fromEntries(setsWon));
}

/** Legs won per side in each played set, seat order (`"3–1 · 2–3"`); blank without sets. */
export function setLegScoresText(
  config: FiveOhOneAnySnapshot,
  state: FiveOhOneState | null,
  seats: readonly { sideKey: string }[],
): string {
  const match = withSets(config, state);
  if (!match) return "";
  return match.sets
    .filter((set) => Math.max(0, ...Object.values(set.legsWon)) > 0)
    .map((set) => seatTally(seats, set.legsWon))
    .join(" · ");
}
