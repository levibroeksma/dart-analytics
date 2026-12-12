import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  numberBullMissBoardPlay,
  seatRaceResults,
} from "@lib/game/seat-race-play";
import { englishCricketSeatResult } from "@lib/game/english-cricket-seats";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import { isEitherBull } from "@modules/game/board-progression.module";
import type { RulesetVersionKey } from "@lib/types";
import type {
  EnglishCricketSeatState,
  EnglishCricketState,
} from "@modules/types";
import type {
  EnglishCricketPlayContext,
  EnglishCricketResultsSnapshot,
  GamePreviewSegment,
} from "./types";
import {
  EnglishCricketEngine,
  foldEnglishCricketState,
} from "@modules/game/english-cricket.engine.module";

const GAME_TYPE_KEY = "ENGLISH_CRICKET";
const RULESET_VERSION_KEY: RulesetVersionKey = "ENGLISH_CRICKET_V1";

type CricketLabel = "runs" | "role" | "wickets" | "best";

/** Whether `seat` bats the innings in play. */
function bats(
  context: EnglishCricketPlayContext,
  seat: EnglishCricketSeatState,
) {
  return context.state()?.batterRef === seat.participantRef;
}

/** `englishCricketPlay`'s seat readouts; each reads its instance through `this`. */
const englishCricketPlayReadouts = {
  state(this: EnglishCricketPlayContext): EnglishCricketState | null {
    const { configSnapshot, stages, turns } = this.$store.game;
    return configSnapshot
      ? foldEnglishCricketState({ stages, turns }, configSnapshot)
      : null;
  },

  /** Play-header subtitle: `INNINGS 1 · YOU BAT`; blank before config loads. */
  subtitle(this: EnglishCricketPlayContext): string {
    const state = this.state();
    if (!state) return "";
    const batter = this.$store.game.seats.find(
      (seat) => seat.participantRef === state.batterRef,
    );
    return joinSubtitle([
      `INNINGS ${state.innings}`,
      batter ? `${batter.displayName.toUpperCase()} BAT` : "",
    ]);
  },

  /** Runs batted, the seat's role this innings, wickets taken bowling and the best visit's runs. */
  ...seatLabelReadouts<
    EnglishCricketPlayContext,
    EnglishCricketSeatState,
    CricketLabel
  >({
    runs: (seat) => String(seat.runs),
    role: (seat, context) => (bats(context, seat) ? "Bat" : "Bowl"),
    wickets: (seat) => String(seat.wickets),
    best: (seat) => String(seat.bestVisit),
  }),

  /** The open (or last) visit's darts: a bull is a hit for the bowler, a scoring dart for the batter. */
  previewSegments(this: EnglishCricketPlayContext): GamePreviewSegment[] {
    const state = this.state();
    const batting = state?.activeParticipantRef === state?.batterRef;
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) =>
        (batting ? dart.score > 0 : isEitherBull(dart)) ? "hit" : "miss",
    );
  },
};

export function englishCricketPlay() {
  return {
    ...numberBullMissBoardPlay<
      EnglishCricketEngine,
      EnglishCricketResultsSnapshot
    >({
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      isEngine: (engine): engine is EnglishCricketEngine =>
        engine instanceof EnglishCricketEngine,
    }),
    ...englishCricketPlayReadouts,
    ...seatRaceResults(englishCricketSeatResult, "Draw"),
  };
}
