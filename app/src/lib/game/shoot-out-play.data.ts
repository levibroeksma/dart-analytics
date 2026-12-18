import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  numberBullMissBoardPlay,
  seatRaceResults,
  storeFoldedState,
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
  ShootOutStanding,
} from "./types";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import {
  ShootOutEngine,
  foldShootOutState,
  lastVisitHits,
} from "@modules/game/shoot-out.engine.module";

/** `shootOutPlay`'s readouts; each reads its instance through `this`. */
const shootOutPlayReadouts = {
  state: storeFoldedState(foldShootOutState),

  /** Play-header subtitle: the numbers still open. */
  subtitle(this: ShootOutPlayContext): string {
    const state = this.state();
    return state ? `${state.open.length} open` : "";
  },

  /** The open count over the numbers strip; blank before the state folds. */
  openCountLabel(this: ShootOutPlayContext): string {
    const state = this.state();
    return state ? String(state.open.length) : "";
  },

  /** What a hit is worth this visit: `Each hit ×18`. */
  multiplierCaption(this: ShootOutPlayContext): string {
    const state = this.state();
    return state ? `Each hit ×${state.multiplier}` : "";
  },

  /** Whether `number` is still open (the strip dims closed ones). */
  isOpen(this: ShootOutPlayContext, number: number): boolean {
    return this.state()?.open.includes(number) ?? true;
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

  /** The open (or last) visit's darts: a dart that closed a number is a hit. */
  previewSegments(this: ShootOutPlayContext): GamePreviewSegment[] {
    const { turns } = this.$store.game;
    const hits = lastVisitHits(turns);
    return playPreviewSegments(turns, this.hiddenTurnKey, (_dart, index) =>
      hits[index] ? "hit" : "miss",
    );
  },

  /** Final standings, highest total first; empty before results. */
  standings(this: ShootOutPlayContext): ShootOutStanding[] {
    return shootOutStandings(
      this.resultsSnapshot?.seats ?? [],
      this.$store.game.seats.map((seat) => seat.displayName),
    );
  },
};

export function shootOutPlay() {
  return {
    ...numberBullMissBoardPlay<ShootOutEngine, ShootOutResultsSnapshot>({
      gameTypeKey: "SHOOT_OUT",
      rulesetVersionKey: "SHOOT_OUT_V1",
      isEngine: (engine): engine is ShootOutEngine =>
        engine instanceof ShootOutEngine,
    }),
    ...shootOutPlayReadouts,
    ...seatRaceResults(shootOutSeatResult, "It's a tie"),
  };
}
