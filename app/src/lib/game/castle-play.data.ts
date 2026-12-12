import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  numberBullMissBoardPlay,
  seatRaceResults,
} from "@lib/game/seat-race-play";
import { castleSeatResult } from "@lib/game/castle-seats";
import {
  playPreviewSegments,
  seatNumbersPlayAgain,
} from "@lib/game/play-lifecycle";
import { seatNumbersSubtitle } from "@lib/game/play-subtitle";
import type { RulesetVersionKey } from "@lib/types";
import type { CastleSeatState, CastleState } from "@modules/types";
import type {
  CastlePlayContext,
  CastleResultsSnapshot,
  GamePreviewSegment,
} from "./types";
import {
  CASTLE_BRICKS,
  CastleEngine,
  castleBricks,
  foldCastleState,
} from "@modules/game/castle.engine.module";

const GAME_TYPE_KEY = "CASTLE";
const RULESET_VERSION_KEY: RulesetVersionKey = "CASTLE_V1";

type CastleLabel = "bricks" | "number" | "toWin";

/** `castlePlay`'s seat readouts; each reads its instance through `this`. */
const castlePlayReadouts = {
  state(this: CastlePlayContext): CastleState | null {
    const { configSnapshot, stages, turns } = this.$store.game;
    return configSnapshot
      ? foldCastleState({ stages, turns }, configSnapshot)
      : null;
  },

  /** Play-header subtitle: `YOU: 20 · GUEST: 19`; blank before config loads. */
  subtitle(this: CastlePlayContext): string {
    return seatNumbersSubtitle(this.$store.game.configSnapshot);
  },

  /** The castle's bricks, the seat's number, and the bricks still to build. */
  ...seatLabelReadouts<CastlePlayContext, CastleSeatState, CastleLabel>({
    bricks: (seat) => String(seat.bricks),
    number: (seat) => String(seat.number),
    toWin: (seat) => String(CASTLE_BRICKS - seat.bricks),
  }),

  /** The open (or last) visit's darts: a dart that builds or attacks a castle is a hit. */
  previewSegments(this: CastlePlayContext): GamePreviewSegment[] {
    const numbers = this.$store.game.configSnapshot?.seatNumbers ?? [];
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) =>
        castleBricks(dart) > 0 && numbers.includes(dart.hitTargetNumber ?? 0)
          ? "hit"
          : "miss",
    );
  },
};

export function castlePlay() {
  return {
    ...numberBullMissBoardPlay<CastleEngine, CastleResultsSnapshot>({
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      isEngine: (engine): engine is CastleEngine =>
        engine instanceof CastleEngine,
    }),
    ...castlePlayReadouts,
    ...seatRaceResults(castleSeatResult),

    /** Replays the same preset, resending the seat numbers with the starter's number first. */
    playAgain(this: CastlePlayContext) {
      return seatNumbersPlayAgain(
        this,
        GAME_TYPE_KEY,
        RULESET_VERSION_KEY,
        (engine) => (engine instanceof CastleEngine ? engine : null),
      );
    },
  };
}
