import { replayFacts } from "@modules/stats/replay.module";
import { dartLabel } from "@modules/stats/sections/checkout-path.module";
import type {
  LoadedReplayTurn,
  ReplayCell,
  ReplayFold,
  ReplayPresenter,
  ReplaySelectedTurn,
  ReplaySessionLine,
  ReplayTurnView,
} from "@lib/types";
import type { TurnFact } from "@modules/types";

/** A stored turn as the engine fact its darts are labelled and placed from. */
export function turnFactOf(turn: LoadedReplayTurn): TurnFact {
  return replayFacts([], [turn]).turns[0]!;
}

/** The stored darts and visit total a turn's row shows, whatever the fold made of it. */
export function storedTurnView(
  turn: LoadedReplayTurn,
): Pick<ReplayTurnView, "darts" | "total"> {
  return {
    darts: turnFactOf(turn).darts.map((dart) => ({
      dartNumber: dart.sequence,
      label: dartLabel(dart),
    })),
    total: turn.turnTotalScore,
  };
}

/**
 * Turn `index`'s presenter cells, `[]` when derived values are unavailable
 * or the presenter throws on that turn: one bad turn is skipped, never
 * guessed, and never breaks the list.
 */
export function presenterCells(
  fold: ReplayFold | null,
  presenter: ReplayPresenter | null,
  index: number,
): ReplayCell[] {
  if (!fold?.ok || presenter === null) return [];
  const step = fold.steps[index];
  if (step === undefined) return [];
  try {
    return presenter.turn(step, fold.snapshot);
  } catch {
    return [];
  }
}

/** `view` as the scrubber shows it: its place among `count` turns, its stage `heading` and, with several seats, who threw it. */
export function selectedTurnView(
  view: ReplayTurnView,
  heading: string | null,
  count: number,
  namesSeat: boolean,
): ReplaySelectedTurn {
  const position = view.index + 1;
  const label = [heading, `Turn ${position} / ${count}`, namesSeat && view.seat]
    .filter(Boolean)
    .join(" · ");
  return { ...view, heading, position, count, label };
}

/** The presenter's session line over a fully loaded replay; `null` when derived values are unavailable. */
export function presenterSessionLine(
  fold: ReplayFold | null,
  presenter: ReplayPresenter | null,
): ReplaySessionLine | null {
  if (!fold?.ok || presenter === null) return null;
  return presenter.session(fold.steps, fold.snapshot);
}
