import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  openTargetReadouts,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import { scramSeatResult, scramStandings } from "@lib/game/scram-seats";
import type { ScramSeatState } from "@modules/types";
import type { GamePreviewSegment, ScramPlayContext } from "./types";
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

  ...openTargetReadouts,

  /** The marks on an open target, for its pips; 0 once closed. */
  marksOn(this: ScramPlayContext, target: number): number {
    return this.state()?.marks[target] ?? 0;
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

  /** The open (or last) visit's darts: a dart that marked or scored on an open target is a hit. */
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
  standings: storedStandings(scramStandings),
};

export function scramPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "SCRAM",
      rulesetVersionKey: "SCRAM_V1",
      settingsVersionKey: "SCRAM_V2",
      isEngine: (engine): engine is ScramEngine =>
        engine instanceof ScramEngine,
      seatResult: scramSeatResult,
      noWinner: "It's a tie",
    },
    scramPlayReadouts,
  );
}
