import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  numberBullMissBoardPlay,
  seatRaceResults,
  storeFoldedState,
} from "@lib/game/seat-race-play";
import { scramSeatResult, scramStandings } from "@lib/game/scram-seats";
import type { ScramSeatState } from "@modules/types";
import type {
  GamePreviewSegment,
  ScramPlayContext,
  ScramResultsSnapshot,
  ScramStanding,
} from "./types";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import {
  ScramEngine,
  foldScramState,
  scramVisitHits,
} from "@modules/game/scram.engine.module";

const ROLE_LABEL = { STOPPER: "Stopper", SCORER: "Scorer", DONE: "Done" };

/** `scramPlay`'s readouts; each reads its instance through `this`. */
const scramPlayReadouts = {
  state: storeFoldedState(foldScramState),

  /** Play-header subtitle: the phase of two. */
  subtitle(this: ScramPlayContext): string {
    const state = this.state();
    return state ? `Phase ${state.phase} of 2` : "";
  },

  /** The open target count over the board strip; blank before the state folds. */
  openCountLabel(this: ScramPlayContext): string {
    const state = this.state();
    return state ? String(state.open.length) : "";
  },

  /** Who stops and who scores this phase: `Levi stops · Sam scores`. */
  rolesCaption(this: ScramPlayContext): string {
    const state = this.state();
    if (!state) return "";
    const nameOf = (role: ScramSeatState["role"]) =>
      this.$store.game.seats.find(
        (seat) =>
          seat.participantRef ===
          state.seats.find((s) => s.role === role)?.participantRef,
      )?.displayName ?? "";
    return `${nameOf("STOPPER")} stops · ${nameOf("SCORER")} scores`;
  },

  /** Whether `target` (1–20, 25 the bull) is still open; every target reads open before the state folds. */
  isOpen(this: ScramPlayContext, target: number): boolean {
    return this.state()?.open.includes(target) ?? true;
  },

  /** Each seat's Scorer total, its role this phase, and the open Scorer visit's points (`–` otherwise). */
  ...seatLabelReadouts<
    ScramPlayContext,
    ScramSeatState,
    "total" | "role" | "visit"
  >({
    total: (seat) => String(seat.total),
    role: (seat) => ROLE_LABEL[seat.role],
    visit: (seat, context) => {
      const state = context.state();
      return state?.activeParticipantRef === seat.participantRef &&
        seat.role === "SCORER" &&
        state.dartsInVisit > 0
        ? String(state.visitPoints)
        : "–";
    },
  }),

  /** The open (or last) visit's darts: a dart that closed or scored on an open target is a hit. */
  previewSegments(this: ScramPlayContext): GamePreviewSegment[] {
    const { turns, stages, configSnapshot } = this.$store.game;
    const hits = configSnapshot
      ? scramVisitHits({ stages, turns }, configSnapshot)
      : [];
    return playPreviewSegments(turns, this.hiddenTurnKey, (_dart, index) =>
      hits[index] ? "hit" : "miss",
    );
  },

  /** Final standings, higher Scorer total first; empty before results. */
  standings(this: ScramPlayContext): ScramStanding[] {
    return scramStandings(
      this.resultsSnapshot?.seats ?? [],
      this.$store.game.seats.map((seat) => seat.displayName),
    );
  },
};

export function scramPlay() {
  return {
    ...numberBullMissBoardPlay<ScramEngine, ScramResultsSnapshot>({
      gameTypeKey: "SCRAM",
      rulesetVersionKey: "SCRAM_V1",
      isEngine: (engine): engine is ScramEngine =>
        engine instanceof ScramEngine,
    }),
    ...scramPlayReadouts,
    ...seatRaceResults(scramSeatResult, "It's a tie"),
  };
}
