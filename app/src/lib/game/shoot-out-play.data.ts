import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  numberBullMissBoardPlay,
  seatRaceResults,
  openTargetReadouts,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  shootOutSeatResult,
  shootOutStandings,
} from "@lib/game/shoot-out-seats";
import type { ShootOutSeatState } from "@modules/types";
import type {
  GamePreviewSegment,
  ShootOutPlayContext,
  ShootOutResultsSnapshot,
} from "./types";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import {
  ShootOutEngine,
  foldShootOutState,
  lastVisitHits,
  shootOutRulesOf,
} from "@modules/game/shoot-out.engine.module";

/** `shootOutPlay`'s readouts; each reads its instance through `this`. */
const shootOutPlayReadouts = {
  state: storeFoldedState(foldShootOutState),

  /** Play-header subtitle: the targets still open. */
  subtitle(this: ShootOutPlayContext): string {
    const state = this.state();
    return state ? `${state.open.length} open` : "";
  },

  ...openTargetReadouts,

  /** Whether the bull is one of this game's targets. */
  bullInPlay(this: ShootOutPlayContext): boolean {
    const { configSnapshot } = this.$store.game;
    return configSnapshot !== null && shootOutRulesOf(configSnapshot).bull;
  },

  /** What a hit is worth this visit: `Each hit ×18`. */
  multiplierCaption(this: ShootOutPlayContext): string {
    const state = this.state();
    return state ? `Each hit ×${state.multiplier}` : "";
  },

  /** Each seat's total, the open visit's points (`—` before a dart) and how many numbers it closed. */
  ...seatLabelReadouts<
    ShootOutPlayContext,
    ShootOutSeatState,
    "total" | "visit" | "closed"
  >({
    total: (seat) => String(seat.total),
    visit: (seat) => (seat.dartsInVisit > 0 ? String(seat.openPoints) : "—"),
    closed: (seat) => String(seat.closed.length),
  }),

  /** The open (or last) visit's darts: a dart that closed a target is a hit. */
  previewSegments(this: ShootOutPlayContext): GamePreviewSegment[] {
    const { turns, configSnapshot } = this.$store.game;
    const hits = configSnapshot ? lastVisitHits(turns, configSnapshot) : [];
    return playPreviewSegments(turns, this.hiddenTurnKey, (_dart, index) =>
      hits[index] ? "hit" : "miss",
    );
  },

  /** Final standings, highest total first; empty before results. */
  standings: storedStandings(shootOutStandings),
};

export function shootOutPlay() {
  return {
    ...numberBullMissBoardPlay<ShootOutEngine, ShootOutResultsSnapshot>({
      gameTypeKey: "SHOOT_OUT",
      rulesetVersionKey: "SHOOT_OUT_V1",
      settingsVersionKey: "SHOOT_OUT_V2",
      isEngine: (engine): engine is ShootOutEngine =>
        engine instanceof ShootOutEngine,
    }),
    ...shootOutPlayReadouts,
    ...seatRaceResults(shootOutSeatResult, "It's a tie"),
  };
}
