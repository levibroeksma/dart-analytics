import { storeFoldedState } from "@lib/game/seat-race-play";
import { keypadSeatRacePlay } from "@lib/game/keypad-seat-play";
import {
  knockoutResultLabel,
  knockoutSeatResult,
} from "@lib/game/knockout-seats";
import type { KnockoutSeatState } from "@modules/types";
import type { KnockoutPlayContext } from "./types";
import {
  lastStandingReadouts,
  lastStandingSeatLabels,
} from "@lib/game/last-standing-play";
import {
  KNOCKOUT_STRIKES,
  KnockoutEngine,
  foldKnockoutState,
} from "@modules/game/knockout.engine.module";

/** `knockoutPlay`'s readouts; each reads its instance through `this`. */
const knockoutPlayReadouts = {
  state: storeFoldedState(foldKnockoutState),

  ...lastStandingReadouts,

  /** Under the target: who opens before it exists, else what a visit must do. */
  targetCaption(this: KnockoutPlayContext): string {
    const state = this.state();
    if (!state) return "";
    return state.target === null
      ? "Opening visit sets the target"
      : "Match or beat it";
  },

  /** Each seat's last visit total, strikes (`1/3`), how its last visit went and the open board visit's sum. */
  ...lastStandingSeatLabels<KnockoutPlayContext, KnockoutSeatState, "strikes">(
    "strikes",
    (seat) => `${seat.strikes}/${KNOCKOUT_STRIKES}`,
    (seat) => knockoutResultLabel(seat.last),
  ),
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
