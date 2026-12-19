import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
  throwerMarksBar,
} from "@lib/game/seat-race-play";
import {
  SHOVE_HAPENNY_FULL_MARKS,
  bedMarks,
  shoveHapennySeatResult,
  shoveHapennyStandings,
} from "@lib/game/shove-hapenny-seats";
import type { ShoveHapennySeatState } from "@modules/types";
import type { ShoveHapennyPlayContext, GamePreviewSegment } from "./types";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import {
  SHOVE_HAPENNY_BEDS,
  ShoveHapennyEngine,
  bedHit,
  closedBeds,
  foldShoveHapennyState,
} from "@modules/game/shove-hapenny.engine.module";

const bedsBar = throwerMarksBar<ShoveHapennySeatState>({
  size: SHOVE_HAPENNY_BEDS,
  what: "beds",
  closed: closedBeds,
  cellLabel: (_seat, index) => String(index + 1),
});

/** `shoveHapennyPlay`'s readouts; each reads its instance through `this`. */
const shoveHapennyPlayReadouts = {
  state: storeFoldedState(foldShoveHapennyState),

  /** Play-header subtitle: the beds in play and the gifting rule. */
  subtitle(this: ShoveHapennyPlayContext): string {
    return this.state() ? `Beds 1–${SHOVE_HAPENNY_BEDS} · surplus gifted` : "";
  },

  /** The thrower's nine beds on the marks bar: closed of nine, `Sam's beds · 3 to close`, each bed with its pips; loading before the state folds. */
  ...bedsBar,

  /** Each seat's beds closed (`4/9`), marks on its beds (`17/27`) and marks it gifted. */
  ...seatLabelReadouts<
    ShoveHapennyPlayContext,
    ShoveHapennySeatState,
    "closed" | "marks" | "gifted"
  >({
    closed: (seat) => `${closedBeds(seat)}/${SHOVE_HAPENNY_BEDS}`,
    marks: (seat) => `${bedMarks(seat)}/${SHOVE_HAPENNY_FULL_MARKS}`,
    gifted: (seat) => String(seat.gifted),
  }),

  /** The open (or last) visit's darts: a dart in beds 1–9 is a hit, anything else is dead. */
  previewSegments(this: ShoveHapennyPlayContext): GamePreviewSegment[] {
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) => (bedHit(dart) ? "hit" : "miss"),
    );
  },

  /** Final standings, furthest first; empty before results. */
  standings: storedStandings(shoveHapennyStandings),
};

export function shoveHapennyPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "SHOVE_HAPENNY",
      rulesetVersionKey: "SHOVE_HAPENNY_V1",
      isEngine: (engine): engine is ShoveHapennyEngine =>
        engine instanceof ShoveHapennyEngine,
      seatResult: shoveHapennySeatResult,
    },
    shoveHapennyPlayReadouts,
  );
}
