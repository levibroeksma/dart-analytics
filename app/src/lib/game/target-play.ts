import { botSeatState, botThrowObservation } from "@lib/game/play-bot-seat";
import {
  activeSeatStateOf,
  botVisualBoardData,
} from "@lib/game/play-screen.data";
import { chooseTarget } from "@modules/dartbot/strategy/dictated.strategy.module";
import type { DartObservation, TurnFact } from "@modules/types";

type SeatRef = { participantRef: string };

type TargetPlayContext<TConfig, TSeat extends SeatRef> = {
  state(): { activeParticipantRef: string; seats: readonly TSeat[] } | null;
  $store: { game: { configSnapshot: TConfig | null; turns: TurnFact[] } };
};

type TapContext<TConfig, TSeat extends SeatRef> = TargetPlayContext<
  TConfig,
  TSeat
> & {
  engine: unknown;
  finished: boolean;
  commitDart(observation: DartObservation): Promise<void>;
};

/** The target a seat throws at, read off its folded state. */
type TargetOf<TConfig, TSeat, TTarget> = (
  seat: TSeat,
  config: TConfig,
) => TTarget;

/**
 * The tap row of a game that sets every dart's target (Around the Clock,
 * Bob's 27): `recordTap` commits what `observe` makes of a tap on the active
 * seat's target, and nothing when it makes none.
 */
export function targetTapActions<TConfig, TSeat extends SeatRef, TTarget, TTap>(
  targetOf: TargetOf<TConfig, TSeat, TTarget>,
  observe: (target: TTarget, tap: TTap) => DartObservation | null,
) {
  return {
    async recordTap(this: TapContext<TConfig, TSeat>, tap: TTap) {
      const seat = activeSeatStateOf(this.state());
      const config = this.$store.game.configSnapshot;
      if (!this.engine || this.finished || !seat || !config) return;
      const observation = observe(targetOf(seat, config), tap);
      if (observation) await this.commitDart(observation);
    },
  };
}

/**
 * A seated DartBot in a game that sets every dart's target: it aims at its
 * own seat's target through the shipped pipeline (skill curve, seeded RNG,
 * dictated strategy, throw engine). The dart index is re-derived from the
 * fact log on every throw, so an undone bot visit re-throws identically from
 * the same seed (`08-DartBot.md` §Determinism and Replay).
 */
export function dictatedBotPlay<TConfig, TSeat extends SeatRef>(
  targetOf: TargetOf<
    TConfig,
    TSeat,
    Parameters<typeof chooseTarget>[0]["target"]
  >,
) {
  return botVisualBoardData(
    (context: TargetPlayContext<TConfig, TSeat>, botSeat) => {
      const { configSnapshot, turns } = context.$store.game;
      const target = targetOf(
        botSeatState(context.state(), botSeat),
        configSnapshot!,
      );
      return botThrowObservation(botSeat, turns, chooseTarget({ target }));
    },
  );
}
