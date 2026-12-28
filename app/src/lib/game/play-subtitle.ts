import type { TargetOrderMode } from "./types";

/** Setup labels for a target-order mode, in setup order; play subtitles uppercase them. */
export const ORDER_MODE_LABELS: Readonly<Record<TargetOrderMode, string>> = {
  LOW_TO_HIGH: "Low → High",
  HIGH_TO_LOW: "High → Low",
  RANDOM: "Random",
};

/** A play-header subtitle: the non-empty parts joined with " · ". */
export function joinSubtitle(parts: readonly string[]): string {
  return parts.filter((part) => part !== "").join(" · ");
}

/**
 * A seat-numbers game's play-header subtitle: `YOU: 20 · GUEST: 19`, each
 * seat's name beside its number; blank before the config loads.
 */
export function seatNumbersSubtitle(
  config: {
    seats: readonly { displayName: string }[];
    seatNumbers: readonly number[];
  } | null,
): string {
  if (!config) return "";
  return joinSubtitle(
    config.seats.map(
      (seat, i) =>
        `${seat.displayName.toUpperCase()}: ${config.seatNumbers[i]}`,
    ),
  );
}

/**
 * A target-order mode's setup label in sentence case (`Low → High`); blank
 * for a missing or unknown mode, since a stored config snapshot may predate it.
 */
export function orderModeSentenceLabel(
  mode: TargetOrderMode | undefined,
): string {
  if (!mode || !Object.hasOwn(ORDER_MODE_LABELS, mode)) return "";
  return ORDER_MODE_LABELS[mode];
}

/** `orderModeSentenceLabel` in subtitle case (`LOW → HIGH`); blank for a missing or unknown mode. */
export function orderModeLabel(mode: TargetOrderMode | undefined): string {
  return orderModeSentenceLabel(mode).toUpperCase();
}

/** `ATTEMPT 4 OF 10` against a budget, held at the last one once it is spent; `ATTEMPT 4` with no budget. */
export function countOfBudget(
  word: string,
  count: number,
  budget: number | null,
): string {
  if (budget === null) return `${word} ${count}`;
  return `${word} ${Math.min(count, budget)} OF ${budget}`;
}
