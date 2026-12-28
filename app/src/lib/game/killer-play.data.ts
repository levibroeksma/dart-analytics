import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
  forActiveSeat,
  seatStateFor,
} from "@lib/game/play-screen.data";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import { matchWinnerName } from "@lib/game/match-result-text";
import { killerSeatResult, outOrderNames } from "@lib/game/killer-seats";
import { numberBullMissTapActions } from "@lib/game/marks-play.data";
import {
  playUploadAndCompleteSession,
  seatNumbersPlayAgain,
  resumeGameEngine,
} from "@lib/game/play-lifecycle";
import { playPreviewSegments } from "@lib/game/play-visit";
import { seatNumbersSubtitle } from "@lib/game/play-subtitle";
import type { RulesetVersionKey } from "@lib/types";
import type { KillerState } from "@modules/types";
import type {
  GamePreviewSegment,
  KillerPlayContext,
  KillerResultsSnapshot,
  MarksRing,
} from "./types";
import {
  KillerEngine,
  foldKillerState,
} from "@modules/game/killer.engine.module";

const GAME_TYPE_KEY = "KILLER";
const RULESET_VERSION_KEY: RulesetVersionKey = "KILLER_V1";

/** Rebuilds the engine for the persisted session from the store's fact log. */
function resumeEngine(
  game: KillerPlayContext["$store"]["game"],
): KillerEngine | null {
  return resumeGameEngine(
    game,
    RULESET_VERSION_KEY,
    (engine): engine is KillerEngine => engine instanceof KillerEngine,
  );
}

/** `killerPlay`'s methods; each reads its instance through `this`. */
const killerPlayMethods = {
  state(this: KillerPlayContext): KillerState | null {
    const config = this.$store.game.configSnapshot;
    if (!config) return null;
    return foldKillerState(
      { stages: this.$store.game.stages, turns: this.$store.game.turns },
      config,
    );
  },

  /** Play-header subtitle: `YOU: 20 · GUEST: 19`; blank before config loads. */
  subtitle(this: KillerPlayContext): string {
    return seatNumbersSubtitle(this.$store.game.configSnapshot);
  },

  livesLabelFor(this: KillerPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat ? String(seat.lives) : "";
  },

  livesLabel(this: KillerPlayContext): string {
    return forActiveSeat(this, (ref) => this.livesLabelFor(ref), "");
  },

  numberLabelFor(this: KillerPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat ? String(seat.number) : "";
  },

  numberLabel(this: KillerPlayContext): string {
    return forActiveSeat(this, (ref) => this.numberLabelFor(ref), "");
  },

  /** `OUT` once eliminated, `KILLER` while armed, else `—`. */
  statusLabelFor(this: KillerPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    if (!seat) return "";
    if (seat.out) return "OUT";
    return seat.killer ? "KILLER" : "—";
  },

  statusLabel(this: KillerPlayContext): string {
    return forActiveSeat(this, (ref) => this.statusLabelFor(ref), "");
  },

  isBullVisit(): boolean {
    return false;
  },

  /** The open (or last) visit's darts: a double is a hit, anything else a miss. */
  previewSegments(this: KillerPlayContext): GamePreviewSegment[] {
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) => (dart.hitZoneKey === "DOUBLE" ? "hit" : "miss"),
    );
  },
};

/** `killerPlay`'s result and replay methods; each reads its instance through `this`. */
const killerPlayResults = {
  uploadAndCompleteSession(this: KillerPlayContext): Promise<void> {
    return playUploadAndCompleteSession(this, (finalState) => ({
      status: "COMPLETE",
      winningSideKey: finalState.winningSideKey,
      outOrder: [...finalState.outOrder],
      seats: finalState.seats.map(killerSeatResult),
    }));
  },

  resultsTitle(this: KillerPlayContext): string {
    const snapshot = this.resultsSnapshot;
    if (!snapshot) return "Session complete";
    const winner = matchWinnerName(
      this.$store.game.seats,
      snapshot.winningSideKey,
    );
    return winner ? `${winner} wins!` : "Session complete";
  },

  /** Eliminated seats' names in elimination order; blank before the results exist. */
  outOrderLabel(this: KillerPlayContext): string {
    const snapshot = this.resultsSnapshot;
    if (!snapshot) return "";
    return outOrderNames(snapshot.outOrder, this.$store.game.seats);
  },

  /** Replays the same preset, resending lives and seat numbers with the starter's number first. */
  playAgain(this: KillerPlayContext) {
    return seatNumbersPlayAgain(
      this,
      GAME_TYPE_KEY,
      RULESET_VERSION_KEY,
      (engine) => (engine instanceof KillerEngine ? engine : null),
    );
  },
};

export function killerPlay() {
  return {
    ...playScreenState<KillerEngine, KillerResultsSnapshot>(),
    ...playAgainStarterData(),
    ...boardPlayActions({ gameTypeKey: GAME_TYPE_KEY, resume: resumeEngine }),
    ...playScreenActions(),

    ring: "SINGLE" as MarksRing,
    ...killerPlayMethods,
    ...numberBullMissTapActions(),
    ...killerPlayResults,
  };
}
