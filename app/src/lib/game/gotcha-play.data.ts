import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { storeFoldedState } from "@lib/game/seat-race-play";
import { keypadSeatRacePlay } from "@lib/game/keypad-seat-play";
import { gotchaLastVisitLabel, gotchaSeatResult } from "@lib/game/gotcha-seats";
import { joinSubtitle } from "@lib/game/play-subtitle";
import type { GotchaSeatState } from "@modules/types";
import type { GotchaPlayContext } from "./types";
import {
  GOTCHA_TARGET,
  GotchaEngine,
  foldGotchaState,
} from "@modules/game/gotcha.engine.module";

type GotchaLabel = "total" | "visit" | "last" | "kills";

/** `gotchaPlay`'s seat readouts; each reads its instance through `this`. */
const gotchaPlayReadouts = {
  state: storeFoldedState(foldGotchaState),

  /** Play-header subtitle: the exact target every seat counts up to. */
  subtitle(this: GotchaPlayContext): string {
    return this.$store.game.configSnapshot
      ? joinSubtitle([`First to exactly ${GOTCHA_TARGET}`])
      : "";
  },

  /**
   * Total toward 301; the open board visit's dart sum (`—` before a dart);
   * the last visit (`+60`, `0`, `Bust`, `Kill`); kills made.
   */
  ...seatLabelReadouts<GotchaPlayContext, GotchaSeatState, GotchaLabel>({
    total: (seat) => String(seat.total),
    visit: (seat) => (seat.dartsInVisit > 0 ? String(seat.openTotal) : "—"),
    last: (seat, context) => {
      const { configSnapshot, turns } = context.$store.game;
      return configSnapshot
        ? gotchaLastVisitLabel(turns, configSnapshot, seat.participantRef)
        : "";
    },
    kills: (seat) => String(seat.killsMade),
  }),
};

export function gotchaPlay() {
  return keypadSeatRacePlay(
    {
      gameTypeKey: "GOTCHA",
      rulesetVersionKey: "GOTCHA_V1",
      isEngine: (engine): engine is GotchaEngine =>
        engine instanceof GotchaEngine,
      seatResult: gotchaSeatResult,
    },
    gotchaPlayReadouts,
  );
}
