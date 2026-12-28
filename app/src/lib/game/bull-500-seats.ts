import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import {
  BULL_500_DARTS_PER_VISIT,
  bull500Unlocked,
  bull500VisitPoints,
} from "@modules/game/bull-500.engine.module";
import { BULL_TARGET_NUMBER } from "@modules/game/board-progression.module";
import type { Bull500SeatResult, GamePreviewSegment } from "@lib/types";
import type {
  Bull500SeatState,
  Bull500TimedRuns,
  TurnFact,
} from "@modules/types";

function closedVisits(
  turns: readonly TurnFact[],
  participantRef: string,
): TurnFact[] {
  return turns.filter(
    (turn) =>
      turn.participantRef === participantRef &&
      turn.darts.length >= BULL_500_DARTS_PER_VISIT,
  );
}

/** Whether a visit's unlock left a scoring dart: a bull on dart 1 or 2. */
export function bull500UsefulUnlock(turn: TurnFact): boolean {
  return bull500Unlocked(turn.darts.slice(0, 2));
}

/** Useful unlock rate over a seat's closed visits, as a whole percent; `0%` before any visit. */
export function bull500UsefulUnlockRate(
  turns: readonly TurnFact[],
  participantRef: string,
): string {
  const closed = closedVisits(turns, participantRef);
  if (closed.length === 0) return "0%";
  const useful = closed.filter(bull500UsefulUnlock).length;
  return `${Math.round((useful / closed.length) * 100)}%`;
}

/** A timed session's best run: the fewest visits to the target, or the highest total while none got there. */
export function bull500BestRunLabel(
  runs: Bull500TimedRuns,
  target: number,
): string {
  const { bestVisits, bestTotal } = runs;
  if (bestVisits === null) return `${bestTotal} of ${target}`;
  return `${bestVisits} ${bestVisits === 1 ? "visit" : "visits"}`;
}

/** Projects one folded Bull 500 seat, with its turns, to its results row. */
export function bull500SeatResult(
  seat: Bull500SeatState,
  turns: readonly TurnFact[],
  target: number,
): Bull500SeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: seat.total,
    visits: seat.visits,
    darts: seat.dartsThrown,
    bestVisit: seat.bestVisit,
    usefulUnlockRate: bull500UsefulUnlockRate(turns, seat.participantRef),
    runs: seat.timed?.completed ?? null,
    bestRun: seat.timed ? bull500BestRunLabel(seat.timed, target) : null,
  };
}

/**
 * The last-visit tile text for a seat's last closed visit: `+80` when it
 * scored, `0` when a bull came too late or the darts missed the live numbers, `Locked`
 * when no bull was hit; `—` before a first visit.
 */
export function bull500LastVisitLabel(
  turns: readonly TurnFact[],
  participantRef: string,
  liveNumbers: readonly number[],
): string {
  const last = closedVisits(turns, participantRef).at(-1);
  if (!last) return "—";
  const points = bull500VisitPoints(last.darts, liveNumbers);
  if (points > 0) return `+${points}`;
  return bull500Unlocked(last.darts) ? "0" : "Locked";
}

/** The play subtitle: the target and the live segment; a timed session names its run and the best one so far. */
export function bull500Subtitle(
  { target, liveNumbers }: { target: number; liveNumbers: readonly number[] },
  timed: Bull500TimedRuns | undefined,
): string {
  if (timed) {
    const best = bull500BestRunLabel(timed, target);
    return joinSubtitle([
      `Run ${timed.run}`,
      timed.completed > 0 ? `Best ${best}` : `First to ${target}`,
    ]);
  }
  const live =
    liveNumbers.length === 1 ? `${liveNumbers[0]}s` : liveNumbers.join("/");
  return joinSubtitle([`Bull, then ${live}`, `First to ${target}`]);
}

/** The results title: the runs a timed session completed, else the visits it took. */
export function bull500ResultsTitle(
  seat: Pick<Bull500SeatResult, "runs" | "visits">,
  target: number,
): string {
  if (seat.runs === null) return `${target} in ${seat.visits} visits`;
  return `Time: ${seat.runs} ${seat.runs === 1 ? "run" : "runs"} completed`;
}

/** The open (or last) visit's darts: a bull or a live number is a hit. */
export function bull500PreviewSegments(
  turns: readonly TurnFact[],
  hiddenTurnKey: string | null,
  liveNumbers: readonly number[],
): GamePreviewSegment[] {
  const scoring = new Set<number | null>([BULL_TARGET_NUMBER, ...liveNumbers]);
  return playPreviewSegments(turns, hiddenTurnKey, (dart) =>
    scoring.has(dart.hitTargetNumber) ? "hit" : "miss",
  );
}
