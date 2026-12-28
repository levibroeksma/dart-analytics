import { chipPage } from "../exercise-preview";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import { checkoutPercentageDisplay } from "@lib/game/play-visit-stats";
import type { TrackTarget } from "@modules/types";
import type {
  DartEngineSlot,
  PathChipReadouts,
  RoutinePlayContext,
} from "@lib/types";

/** The state an open engine slot derives. */
type SlotState<S extends DartEngineSlot> = ReturnType<
  NonNullable<RoutinePlayContext[S]>["state"]
>;

/** One stop on a chip route: a board target, a score to check out, or a ready label. */
type ChipStop = TrackTarget | number | string;

/** Chips per page for three-character labels (`100`, `D10`): four fit the play column. */
export const WIDE_CHIPS = 4;

/** Readouts that each derive a value from the slot's engine state, `empty` while no engine is open. */
export function stateReadouts<S extends DartEngineSlot, T, N extends string>(
  slot: S,
  empty: T,
  readouts: Record<N, (state: SlotState<S>) => T>,
): Record<N, (this: RoutinePlayContext) => T> {
  const readout = (derive: (state: SlotState<S>) => T) =>
    function (this: RoutinePlayContext): T {
      const state = this[slot]?.state() as SlotState<S> | undefined;
      return state ? derive(state) : empty;
    };
  return Object.fromEntries(
    Object.entries<(state: SlotState<S>) => T>(readouts).map(
      ([name, derive]) => [name, readout(derive)],
    ),
  ) as Record<N, (this: RoutinePlayContext) => T>;
}

/** Readouts that each show one numeric field of the slot's engine state, 0 while no engine is open. */
export function countReadouts<S extends DartEngineSlot, N extends string>(
  slot: S,
  fields: Record<N, keyof SlotState<S>>,
): Record<N, (this: RoutinePlayContext) => number> {
  const derive = Object.entries<keyof SlotState<S>>(fields).map(
    ([name, field]) => [
      name,
      (state: SlotState<S>) => Number(state[field] ?? 0),
    ],
  );
  return stateReadouts(slot, 0, Object.fromEntries(derive));
}

/** Readouts that each show one count over another as a percentage, zero while no engine is open. */
export function rateReadouts<S extends DartEngineSlot, N extends string>(
  slot: S,
  rates: Record<N, readonly [keyof SlotState<S>, keyof SlotState<S>]>,
  display = checkoutPercentageDisplay,
): Record<N, (this: RoutinePlayContext) => string> {
  const derive = Object.entries<
    readonly [keyof SlotState<S>, keyof SlotState<S>]
  >(rates).map(([name, [part, whole]]) => [
    name,
    (state: SlotState<S>) =>
      display(Number(state[part] ?? 0), Number(state[whole] ?? 0)),
  ]);
  return stateReadouts(slot, display(0, 0), Object.fromEntries(derive));
}

/** A stop's chip text: `RouteChips` splits on spaces, so a zone's words join with a no-break space. */
function chipLabel(target: ChipStop): string {
  if (typeof target !== "object") return String(target);
  return boardTargetLabel(target).replace(" ", "\u00a0");
}

/**
 * A path exercise's two chip readouts: the path paged around the current
 * entry, space-joined for `RouteChips`, and that entry's chip on the page,
 * both read at `indexOf(this)`, at most `maxChips` to a page (`chipPage`).
 */
export function pathChipReadouts<P extends string>(
  prefix: P,
  path:
    readonly ChipStop[] | ((ctx: RoutinePlayContext) => readonly ChipStop[]),
  indexOf: (ctx: RoutinePlayContext) => number,
  maxChips?: number,
): PathChipReadouts<P> {
  const pageOf = (ctx: RoutinePlayContext) => {
    const stops = typeof path === "function" ? path(ctx) : path;
    return chipPage(stops.map(chipLabel), indexOf(ctx), maxChips);
  };
  return {
    [`${prefix}Route`](this: RoutinePlayContext) {
      return pageOf(this).chips.join(" ");
    },
    [`${prefix}ChipIndex`](this: RoutinePlayContext) {
      return pageOf(this).index;
    },
  } as PathChipReadouts<P>;
}
