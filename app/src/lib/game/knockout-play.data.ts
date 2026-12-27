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
  KnockoutEngine,
  foldKnockoutState,
  knockoutRulesOf,
} from "@modules/game/knockout.engine.module";

/** `knockoutPlay`'s readouts; each reads its instance through `this`. */
const knockoutPlayReadouts = {
  state: storeFoldedState(foldKnockoutState),

  ...lastStandingReadouts,

  /** Under the target: who opens before it exists, else what a visit must do. */
  targetCaption(this: KnockoutPlayContext): string {
    const state = this.state();
    if (!state) return "";
    if (state.target === null) return "Opening visit sets the target";
    const { equalScore } = knockoutRulesOf(this.$store.game.configSnapshot!);
    return equalScore === "SURVIVES" ? "Match or beat it" : "Beat it";
  },

  /** Each seat's last visit total, strikes (`1/3`), how its last visit went and the open board visit's sum. */
  ...lastStandingSeatLabels<KnockoutPlayContext, KnockoutSeatState, "strikes">(
    "strikes",
    (seat, { $store: { game } }) =>
      `${seat.strikes}/${knockoutRulesOf(game.configSnapshot!).strikes}`,
    (seat) => knockoutResultLabel(seat.last),
  ),
};

export function knockoutPlay() {
  return keypadSeatRacePlay(
    {
      gameTypeKey: "KNOCKOUT",
      rulesetVersionKey: "KNOCKOUT_V1",
      settingsVersionKey: "KNOCKOUT_V2",
      engineClass: KnockoutEngine,
      seatResult: knockoutSeatResult,
    },
    knockoutPlayReadouts,
  );
}
