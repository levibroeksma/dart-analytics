import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { storeFoldedState } from "@lib/game/seat-race-play";
import { keypadSeatRacePlay } from "@lib/game/keypad-seat-play";
import { oversResultLabel, oversSeatResult } from "@lib/game/overs-seats";
import type { OversSeatState } from "@modules/types";
import type { OversPlayContext } from "./types";
import {
  OVERS_LIVES,
  OversEngine,
  foldOversState,
} from "@modules/game/overs.engine.module";

type OversLabel = "lives" | "target" | "last" | "visit";

/** `oversPlay`'s seat readouts; each reads its instance through `this`. */
const oversPlayReadouts = {
  state: storeFoldedState(foldOversState),

  /** Play-header subtitle: `Round 3 · Beat your last visit`; blank before config loads. */
  subtitle(this: OversPlayContext): string {
    const state = this.state();
    return state ? `Round ${state.round} · Beat your last visit` : "";
  },

  /** Lives (`2/3`, `Out`), the seat's target (`—` before its opening visit), how its last visit went and the open board visit's sum. */
  ...seatLabelReadouts<OversPlayContext, OversSeatState, OversLabel>({
    lives: (seat) => (seat.out ? "Out" : `${seat.lives}/${OVERS_LIVES}`),
    target: (seat) => (seat.target === null ? "—" : String(seat.target)),
    last: (seat) => oversResultLabel(seat.last),
    visit: (seat) => (seat.dartsInVisit > 0 ? String(seat.openTotal) : "—"),
  }),
};

export function oversPlay() {
  return keypadSeatRacePlay(
    {
      gameTypeKey: "OVERS",
      rulesetVersionKey: "OVERS_V1",
      isEngine: (engine): engine is OversEngine =>
        engine instanceof OversEngine,
      seatResult: oversSeatResult,
    },
    oversPlayReadouts,
  );
}
