import { openVisitLabel, seatLabelReadouts } from "@lib/game/play-screen.data";
import { storeFoldedState } from "@lib/game/seat-race-play";
import { keypadSeatRacePlay } from "@lib/game/keypad-seat-play";
import {
  knockoutResultLabel,
  knockoutSeatResult,
} from "@lib/game/knockout-seats";
import type { KnockoutSeatState } from "@modules/types";
import type { KnockoutPlayContext, KnockoutStanding } from "./types";
import {
  KNOCKOUT_STRIKES,
  KnockoutEngine,
  foldKnockoutState,
} from "@modules/game/knockout.engine.module";

type KnockoutLabel = "score" | "strikes" | "last" | "visit";

/** `knockoutPlay`'s readouts; each reads its instance through `this`. */
const knockoutPlayReadouts = {
  state: storeFoldedState(foldKnockoutState),

  /** Play-header subtitle: `Round 3 · 3 left`; blank before config loads. */
  subtitle(this: KnockoutPlayContext): string {
    const state = this.state();
    if (!state) return "";
    const left = state.seats.filter((seat) => !seat.out).length;
    return `Round ${state.round} · ${left} left`;
  },

  /** The shared target (`—` before the opening visit). */
  targetLabel(this: KnockoutPlayContext): string {
    const target = this.state()?.target ?? null;
    return target === null ? "—" : String(target);
  },

  /** Under the target: who opens before it exists, else what a visit must do. */
  targetCaption(this: KnockoutPlayContext): string {
    const state = this.state();
    if (!state) return "";
    return state.target === null
      ? "Opening visit sets the target"
      : "Match or beat it";
  },

  /** Play Again keeps the seat order (`knockout.md` §Config & presets): no starter step. */
  requestPlayAgain(this: KnockoutPlayContext) {
    return this.playAgain();
  },

  /** Final standings, winner first then reverse order out, with each seat's display name; empty before results. */
  standings(this: KnockoutPlayContext): KnockoutStanding[] {
    const seats = this.resultsSnapshot?.seats ?? [];
    return seats
      .map((row, index) => ({
        ...row,
        name: this.$store.game.seats[index]?.displayName ?? "",
        winner: row.place === "1st",
      }))
      .sort((a, b) => a.place.localeCompare(b.place));
  },

  /** Each seat's last visit total (`—` before one), strikes (`1/3`, `Out`), how its last visit went and the open board visit's sum. */
  ...seatLabelReadouts<KnockoutPlayContext, KnockoutSeatState, KnockoutLabel>({
    score: (seat) =>
      seat.lastVisitTotal === null ? "—" : String(seat.lastVisitTotal),
    strikes: (seat) =>
      seat.out ? "Out" : `${seat.strikes}/${KNOCKOUT_STRIKES}`,
    last: (seat) => knockoutResultLabel(seat.last),
    visit: openVisitLabel,
  }),
};

export function knockoutPlay() {
  return keypadSeatRacePlay(
    {
      gameTypeKey: "KNOCKOUT",
      rulesetVersionKey: "KNOCKOUT_V1",
      engineClass: KnockoutEngine,
      seatResult: knockoutSeatResult,
    },
    knockoutPlayReadouts,
  );
}
