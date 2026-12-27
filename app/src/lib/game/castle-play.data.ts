import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  numberBullMissBoardPlay,
  seatRaceResults,
} from "@lib/game/seat-race-play";
import { CASTLE_DEFAULTS } from "@lib/game/rulesets/default-settings";
import { castleSeatResult } from "@lib/game/castle-seats";
import {
  playPreviewSegments,
  replayedVersion,
  seatNumbersPlayAgain,
} from "@lib/game/play-lifecycle";
import { seatNumbersSubtitle } from "@lib/game/play-subtitle";
import type { CastleSnapshot, CastleV2Snapshot } from "@lib/types";
import type { CastleSeatState, CastleState } from "@modules/types";
import type {
  CastlePlayContext,
  CastleResultsSnapshot,
  GamePreviewSegment,
} from "./types";
import {
  CastleEngine,
  castleRulesOf,
  castleVisitHits,
  foldCastleState,
} from "@modules/game/castle.engine.module";

const GAME_TYPE_KEY = "CASTLE";
const VERSIONS = {
  rulesetVersionKey: "CASTLE_V1",
  settingsVersionKey: "CASTLE_V2",
} as const;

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

  /** The game's rules; the defaults before config loads. */
  rules(this: CastlePlayContext): typeof CASTLE_DEFAULTS {
    const config = this.$store.game.configSnapshot;
    return config ? castleRulesOf(config) : CASTLE_DEFAULTS;
  },

  /** The castle's bricks, the seat's number, and the bricks still to build (`Bull` once a full castle needs one). */
  ...seatLabelReadouts<CastlePlayContext, CastleSeatState, CastleLabel>({
    bricks: (seat) => String(seat.bricks),
    number: (seat) => String(seat.number),
    toWin: (seat, context) => {
      const { bricks, finishOnBull } = context.rules();
      const left = bricks - seat.bricks;
      return left === 0 && finishOnBull ? "Bull" : String(left);
    },
  }),

  /** The open (or last) visit's darts: a dart that builds, attacks or crowns a castle is a hit. */
  previewSegments(this: CastlePlayContext): GamePreviewSegment[] {
    const { configSnapshot, stages, turns } = this.$store.game;
    const hits = configSnapshot
      ? castleVisitHits({ stages, turns }, configSnapshot)
      : [];
    return playPreviewSegments(turns, this.hiddenTurnKey, (_dart, index) =>
      hits[index] ? "hit" : "miss",
    );
  },
};

export function castlePlay() {
  return {
    ...numberBullMissBoardPlay<CastleEngine, CastleResultsSnapshot>({
      gameTypeKey: GAME_TYPE_KEY,
      ...VERSIONS,
      isEngine: (engine): engine is CastleEngine =>
        engine instanceof CastleEngine,
    }),
    ...castlePlayReadouts,
    ...seatRaceResults(castleSeatResult),

    /** Replays the same version and settings, resending the seat numbers with the starter's number first. */
    playAgain(this: CastlePlayContext) {
      return seatNumbersPlayAgain(
        this,
        GAME_TYPE_KEY,
        replayedVersion<CastleSnapshot | CastleV2Snapshot>(
          this.$store.game.rulesetVersionKey,
          VERSIONS,
        ).key,
        (engine) => (engine instanceof CastleEngine ? engine : null),
      );
    },
  };
}
