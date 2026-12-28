import type { LoadedReplayTurn, ReplaySeatSummary } from "@lib/types";

/** The lowest visit total the turn chart and the summaries count as 100+. */
export const TON = 100;

/** Darts a turn-total-only turn counts as toward the 3-dart average. */
const DARTS_PER_VISIT = 3;

function figuresOf(
  participantId: string,
  turns: readonly LoadedReplayTurn[],
): Omit<ReplaySeatSummary, "seat"> {
  const totals = turns.map((turn) => turn.turnTotalScore);
  const total = totals.reduce((acc, value) => acc + value, 0);
  const darts = turns.reduce(
    (acc, turn) => acc + (turn.darts.length || DARTS_PER_VISIT),
    0,
  );
  return {
    participantId,
    average: ((total / darts) * DARTS_PER_VISIT).toFixed(1),
    total,
    tons: totals.filter((value) => value >= TON).length,
    best: Math.max(...totals),
  };
}

/** Each seat's 3-dart average, total, 100+ visits and best visit, in first-turn order. */
export function seatFiguresOf(
  turns: readonly LoadedReplayTurn[],
): Omit<ReplaySeatSummary, "seat">[] {
  const seats = new Set(turns.map((turn) => turn.participantId));
  return [...seats].map((participantId) =>
    figuresOf(
      participantId,
      turns.filter((turn) => turn.participantId === participantId),
    ),
  );
}
