import {
  GOTCHA_RULES,
  foldGotchaState,
  gotchaVisitResult,
} from "@modules/game/gotcha.engine.module";
import type { GotchaSeatResult, GotchaSnapshot, Seated } from "@lib/types";
import type { GotchaSeatState, TurnFact } from "@modules/types";

/** Projects one folded Gotcha seat to its stored result row. */
export function gotchaSeatResult(seat: GotchaSeatState): GotchaSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: seat.total,
    visits: seat.visits,
    busts: seat.busts,
    killsMade: seat.killsMade,
    killsSuffered: seat.killsSuffered,
  };
}

function isClosed(turn: TurnFact): boolean {
  return (
    turn.darts.length === 0 || turn.darts.length >= GOTCHA_RULES.dartsPerVisit
  );
}

/**
 * The last-visit tile text for a seat's last closed visit, read by folding
 * the log up to it and through it: `Bust`, `Kill` (`Kill ×2`), `+60` or
 * `0`; `—` before a first visit. The open visit is not a visit yet.
 */
export function gotchaLastVisitLabel(
  turns: readonly TurnFact[],
  config: Seated<GotchaSnapshot>,
  participantRef: string,
): string {
  const index = turns.findLastIndex(
    (turn) => turn.participantRef === participantRef && isClosed(turn),
  );
  if (index < 0) return "—";
  const seatAt = (count: number) =>
    foldGotchaState(
      { stages: [], turns: turns.slice(0, count) as TurnFact[] },
      config,
    ).seats.find((seat) => seat.participantRef === participantRef)!;
  return gotchaVisitResult(seatAt(index), seatAt(index + 1));
}
