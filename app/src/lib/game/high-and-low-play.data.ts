import { storeFoldedState } from "@lib/game/seat-race-play";
import { keypadSeatRacePlay } from "@lib/game/keypad-seat-play";
import {
  highAndLowResultLabel,
  highAndLowSeatResult,
} from "@lib/game/high-and-low-seats";
import type { HighAndLowSeatState } from "@modules/types";
import type { HighAndLowPlayContext } from "./types";
import {
  lastStandingReadouts,
  lastStandingSeatLabels,
} from "@lib/game/last-standing-play";
import {
  HighAndLowEngine,
  foldHighAndLowState,
  highAndLowRulesOf,
} from "@modules/game/high-and-low.engine.module";

/** `highAndLowPlay`'s readouts; each reads its instance through `this`. */
const highAndLowPlayReadouts = {
  state: storeFoldedState(foldHighAndLowState),

  ...lastStandingReadouts,

  /** Under the target: who sets it (opening visit or a re-throw), else what a visit must do. */
  targetCaption(this: HighAndLowPlayContext): string {
    const state = this.state();
    if (!state) return "";
    if (state.target === null) return "Opening visit sets the target";
    if (state.rethrowRef !== null) return "Re-throw sets a new target";
    const { equalScore } = highAndLowRulesOf(this.$store.game.configSnapshot!);
    return equalScore === "LOSES" ? "Beat it" : "Match or beat it";
  },

  /** Each seat's last visit total, lives left, how its last visit went and the open board visit's sum. */
  ...lastStandingSeatLabels<
    HighAndLowPlayContext,
    HighAndLowSeatState,
    "lives"
  >(
    "lives",
    (seat) => String(seat.lives),
    (seat) => highAndLowResultLabel(seat.last),
  ),
};

export function highAndLowPlay() {
  return keypadSeatRacePlay(
    {
      gameTypeKey: "HIGH_AND_LOW",
      rulesetVersionKey: "HIGH_AND_LOW_V1",
      settingsVersionKey: "HIGH_AND_LOW_V2",
      engineClass: HighAndLowEngine,
      seatResult: highAndLowSeatResult,
    },
    highAndLowPlayReadouts,
  );
}
