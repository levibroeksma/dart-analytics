import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
  throwerMarksBar,
} from "@lib/game/seat-race-play";
import {
  bedMarks,
  shoveHapennySeatResult,
  shoveHapennyStandings,
} from "@lib/game/shove-hapenny-seats";
import { SHOVE_HAPENNY_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { ShoveHapennySeatState } from "@modules/types";
import type { ShoveHapennyPlayContext, GamePreviewSegment } from "./types";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import {
  MARKS_TO_CLOSE_BED,
  ShoveHapennyEngine,
  bedHit,
  closedBeds,
  foldShoveHapennyState,
  shoveHapennyRulesOf,
} from "@modules/game/shove-hapenny.engine.module";

const bedsBar = throwerMarksBar<ShoveHapennySeatState>({
  loading: SHOVE_HAPENNY_DEFAULTS.beds,
  what: "beds",
  closed: closedBeds,
  cellLabel: (_seat, index) => String(index + 1),
});

/** `shoveHapennyPlay`'s readouts; each reads its instance through `this`. */
const shoveHapennyPlayReadouts = {
  state: storeFoldedState(foldShoveHapennyState),

  /** Play-header subtitle: the beds in play and where surplus marks go. */
  subtitle(this: ShoveHapennyPlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    const { beds, surplus } = shoveHapennyRulesOf(config);
    return `Beds 1–${beds} · surplus ${surplus === "LOST" ? "lost" : "gifted"}`;
  },

  /** The thrower's beds on the marks bar: closed of all, `Sam's beds · 3 to close`, each bed with its pips; loading before the state folds. */
  ...bedsBar,

  /** Each seat's beds closed (`4/9`), marks on its beds (`17/27`) and marks it gifted. */
  ...seatLabelReadouts<
    ShoveHapennyPlayContext,
    ShoveHapennySeatState,
    "closed" | "marks" | "gifted"
  >({
    closed: (seat) => `${closedBeds(seat)}/${seat.marks.length}`,
    marks: (seat) =>
      `${bedMarks(seat)}/${seat.marks.length * MARKS_TO_CLOSE_BED}`,
    gifted: (seat) => String(seat.gifted),
  }),

  /** The open (or last) visit's darts: a dart in a bed is a hit, anything else is dead. */
  previewSegments(this: ShoveHapennyPlayContext): GamePreviewSegment[] {
    const { turns, configSnapshot } = this.$store.game;
    const beds = configSnapshot ? shoveHapennyRulesOf(configSnapshot).beds : 0;
    return playPreviewSegments(turns, this.hiddenTurnKey, (dart) =>
      bedHit(dart, beds) ? "hit" : "miss",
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
      settingsVersionKey: "SHOVE_HAPENNY_V2",
      isEngine: (engine): engine is ShoveHapennyEngine =>
        engine instanceof ShoveHapennyEngine,
      seatResult: shoveHapennySeatResult,
    },
    shoveHapennyPlayReadouts,
  );
}
