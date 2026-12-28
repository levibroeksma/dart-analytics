import { seatStateFor } from "@lib/game/play-screen.data";
import { rulesFor } from "./config";
import type { FiveOhOnePlayContext } from "@lib/types";

/** What opens a leg, per in rule, as the closed seat's hint names it. */
const OPENING_HINTS = {
  STRAIGHT_IN: "",
  DOUBLE_IN: "Not open · hit a double",
  MASTER_IN: "Not open · hit a double or triple",
} as const;

/** What the throwing seat needs to open its leg, under an in rule that closes it. */
export const fiveOhOneOpeningReadouts = {
  /** Whether the throwing seat still needs the dart that opens its leg. */
  needsOpening(this: FiveOhOnePlayContext): boolean {
    const state = this.state();
    if (!state || state.status !== "IN_PROGRESS") return false;
    return seatStateFor(state, state.activeParticipantRef)?.isClosed === true;
  },

  /** What opens the leg; on the keypad also how to enter the visit. Blank once open. */
  openingHint(this: FiveOhOnePlayContext): string {
    if (!this.needsOpening()) return "";
    const { inRule } = rulesFor(this);
    const hint = OPENING_HINTS[inRule];
    return this.$store.game.inputModeKey === "VISUAL_BOARD"
      ? hint
      : `${hint}, then count from that dart`;
  },
};
