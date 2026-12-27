import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  markGlyph,
  noughtsAndCrossesSeatResult,
  noughtsAndCrossesStandings,
} from "@lib/game/noughts-and-crosses-seats";
import {
  NoughtsAndCrossesEngine,
  foldNoughtsAndCrossesState,
  noughtsGridOf,
  squareHit,
} from "@modules/game/noughts-and-crosses.engine.module";
import type { NoughtsAndCrossesSeatState } from "@modules/types";
import type { NoughtsAndCrossesPlayContext, NoughtsGridCell } from "./types";

/** `noughtsAndCrossesPlay`'s readouts; each reads its instance through `this`. */
const noughtsAndCrossesPlayReadouts = {
  state: storeFoldedState(foldNoughtsAndCrossesState),

  /** Play-header subtitle: open squares and whose throw (`5 open · Sam throws ◯`), the outcome once over; blank before the state folds. */
  subtitle(this: NoughtsAndCrossesPlayContext): string {
    const state = this.state();
    const seat = state?.seats.find(
      (each) => each.participantRef === state.activeParticipantRef,
    );
    if (state?.status === "COMPLETE")
      return state.winningSideKey ? "Three in a row" : "Draw";
    if (!state || !seat) return "";
    const name = this.$store.game.seats.find(
      (each) => each.participantRef === seat.participantRef,
    )?.displayName;
    const open = state.owners.filter((owner) => owner === null).length;
    return `${open} open · ${name ?? ""} throws ${markGlyph(seat.mark)}`;
  },

  /** The nine squares: each bed's label, its owner's mark, and whether it is open, claimed or on the winning line; skeletons before the state folds. */
  grid(this: NoughtsAndCrossesPlayContext): NoughtsGridCell[] {
    const state = this.state();
    return noughtsGridOf(this.$store.game.configSnapshot ?? {}).map(
      (square, index) => {
        const owner = state?.seats.find(
          (seat) => seat.sideKey === state.owners[index],
        );
        const onLine = state?.winningLine?.includes(index) ?? false;
        return {
          label: square.label,
          mark: owner ? markGlyph(owner.mark) : "",
          state: !state
            ? "loading"
            : onLine
              ? "line"
              : owner
                ? "claimed"
                : "open",
        };
      },
    );
  },

  /** Each seat's squares claimed, mark and darts thrown. */
  ...seatLabelReadouts<
    NoughtsAndCrossesPlayContext,
    NoughtsAndCrossesSeatState,
    "claimed" | "mark" | "darts"
  >({
    claimed: (seat) => String(seat.claimed),
    mark: (seat) => markGlyph(seat.mark),
    darts: (seat) => String(seat.darts),
  }),

  /** Final standings, the line's maker first; empty before results. */
  standings: storedStandings(noughtsAndCrossesStandings),
};

/** Noughts and Crosses play page; the preview shows a dart in a grid square's exact bed as a hit. */
export function noughtsAndCrossesPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "NOUGHTS_AND_CROSSES",
      rulesetVersionKey: "NOUGHTS_AND_CROSSES_V1",
      settingsVersionKey: "NOUGHTS_AND_CROSSES_V2",
      isEngine: (engine): engine is NoughtsAndCrossesEngine =>
        engine instanceof NoughtsAndCrossesEngine,
      seatResult: noughtsAndCrossesSeatResult,
      noWinner: "Draw",
      previewHit: (dart, config) =>
        squareHit(dart, noughtsGridOf(config ?? {})) >= 0,
    },
    noughtsAndCrossesPlayReadouts,
  );
}
