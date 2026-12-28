import type { LoadedReplayTurn, ReplayTurnBar } from "@lib/types";
import { TON } from "@lib/stats/replay-seat-figures";

/** The visit total a full-height turn bar stands for. */
const MAX_VISIT = 180;

/** A visit total as a percent of a 180 visit; a negative one draws none. */
function barPercent(total: number): number {
  return (Math.min(MAX_VISIT, Math.max(0, total)) / MAX_VISIT) * 100;
}

/** One bar per loaded turn, its total as a percent of a 180 visit. */
export function turnBarsOf(
  turns: readonly LoadedReplayTurn[],
  selectedIndex: number | null,
): ReplayTurnBar[] {
  const toneOf = (total: number) => (total >= TON ? "ton" : "plain");
  return turns.map(({ turnTotalScore }, index) => ({
    index,
    heightPercent: barPercent(turnTotalScore),
    tone: index === selectedIndex ? "selected" : toneOf(turnTotalScore),
  }));
}

/** The mean loaded turn total as a percent of a 180 visit; `0` with no turn. */
export function averageBarPercentOf(
  turns: readonly LoadedReplayTurn[],
): number {
  if (turns.length === 0) return 0;
  const sum = turns.reduce((acc, turn) => acc + turn.turnTotalScore, 0);
  return barPercent(sum / turns.length);
}
