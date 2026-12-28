import { markersForTurns } from "@lib/game/board-input.data";
import { turnHeading } from "@lib/stats/replay-headings";
import { replayHeatStamps } from "@lib/stats/replay-heat-stamps";
import { averageBarPercentOf, turnBarsOf } from "@lib/stats/replay-turn-bars";
import {
  presenterCells,
  selectedTurnView,
  storedTurnView,
  turnFactOf,
} from "@lib/stats/replay-turn-view";
import type {
  BoardMarker,
  ReplayReadouts,
  ReplaySelectedTurn,
  ReplayState,
  ReplayTurnBar,
  ReplayTurnReadouts,
  ReplayTurnView,
} from "@lib/types";
import type { HeatStamp } from "@modules/types";

/** What the replay page shows turn by turn, on the board and in the chart. */
export const replayTurnReadouts: ReplayTurnReadouts &
  ThisType<ReplayState & ReplayReadouts> = {
  /**
   * Turn `index` as its row shows it: the stored darts and visit total,
   * plus the presenter's cells only when derived values are available.
   * @throws RangeError for an index that names no loaded turn.
   */
  turnView(index: number): ReplayTurnView {
    const turn = this.turns[index];
    if (!turn) throw new RangeError(`No turn ${index} in this replay.`);
    return {
      index,
      seat: this.participantName(turn.participantId),
      ...storedTurnView(turn),
      cells: presenterCells(this.fold, this.presenter, index),
    };
  },

  /** The selected turn as the scrubber shows it, under its stage heading. */
  get selectedTurn(): ReplaySelectedTurn | null {
    if (this.header === null || this.selectedIndex === null) return null;
    const turn = this.turns[this.selectedIndex];
    if (turn === undefined) return null;
    return selectedTurnView(
      this.turnView(this.selectedIndex),
      turnHeading(this.header.stages, turn.stageId),
      this.turns.length,
      this.header.participants.length > 1,
    );
  },

  /** One bar per loaded turn, the selected one highlighted. */
  get turnBars(): ReplayTurnBar[] {
    return turnBarsOf(this.turns, this.selectedIndex);
  },

  /** Where the chart's dashed average line sits. */
  get averageBarPercent(): number {
    return averageBarPercentOf(this.turns);
  },

  /** Every located loaded dart as heatmap density stamps for the board canvas. */
  get heatStamps(): HeatStamp[] {
    return replayHeatStamps(this.turns);
  },

  /** The selected turn's located darts on the board; none for a turn-total-only turn or an unseen dart. */
  get selectedMarkers(): BoardMarker[] {
    const turn =
      this.selectedIndex === null ? undefined : this.turns[this.selectedIndex];
    return turn ? markersForTurns([turnFactOf(turn)]) : [];
  },
};
