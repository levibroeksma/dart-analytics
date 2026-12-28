import { joinSubtitle } from "@lib/game/play-subtitle";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import type {
  ClockTarget,
  EngineFacts,
  MultiSeatState,
  SeatState,
  SessionProgress,
} from "@modules/types";

/** The seat whose turn it is; undefined once a game is over. */
export function activeOf<TSeat extends SeatState>(
  state: MultiSeatState<TSeat>,
): TSeat | undefined {
  return state.seats.find(
    (seat) => seat.participantRef === state.activeParticipantRef,
  );
}

/** A card's headline value; none for a value that is not known. */
export function big(
  value: string | number | null | undefined,
  label: string,
): SessionProgress["big"] {
  return value === null || value === undefined
    ? null
    : { value: String(value), label };
}

/** The label of the target at `index` on `path`; null past the path's end. */
export function labelAt(
  path: readonly ClockTarget[],
  index: number | undefined,
): string | null {
  const target = index === undefined ? undefined : path[index];
  return target ? boardTargetLabel(target) : null;
}

/** `Round 3 of 10`, never past the last one. */
export function countOf(noun: string, number: number, total: number): string {
  return `${noun} ${Math.min(number, total)} of ${total}`;
}

/** `3 players`. */
export const playersLabel = (config: { seats: readonly unknown[] }): string =>
  `${config.seats.length} players`;

/** `Solo` for one seat, else `several` (`3 players` unless given). */
export const soloOr = (
  config: { seats: readonly unknown[] },
  several = playersLabel(config),
): string => (config.seats.length === 1 ? "Solo" : several);

/**
 * A game's summary: the detail parts read off the folded state, the thrower's
 * seat and the config, and one numeric field of that seat under `label`.
 */
export function seatProgress<
  TConfig,
  TState extends MultiSeatState<SeatState>,
>(game: {
  fold: (facts: EngineFacts, config: TConfig) => TState;
  value: keyof TState["seats"][number];
  label: string;
  detail: (view: {
    state: TState;
    seat: TState["seats"][number] | undefined;
    config: TConfig;
  }) => string[];
}) {
  return (config: TConfig, facts: EngineFacts): SessionProgress => {
    const state = game.fold(facts, config);
    const seat: TState["seats"][number] | undefined = activeOf(state);
    return {
      detail: joinSubtitle(game.detail({ state, seat, config })),
      big: big(seat?.[game.value] as number | null | undefined, game.label),
    };
  };
}
