import { legBarCount, setScoreText } from "@lib/game/five-oh-one-match";
import { formatRemaining } from "@lib/game/play-countdown";
import { isSpeedFiveOhOne } from "@modules/game/match-format.module";
import { rulesFor } from "./config";
import { fiveOhOneSubtitle } from "./subtitle";
import type { FiveOhOnePlayContext } from "@lib/types";

/** The 501 play header and the match's settings it shows; each reads its instance through `this`. */
export const fiveOhOneHeader = {
  /** Play-header subtitle: the open set and leg and the match target (`SET 1 · LEG 2 · FIRST TO 3 SETS`, or `LEG 2 · FIRST TO 3` without sets); blank before config loads. */
  subtitle(this: FiveOhOnePlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    return fiveOhOneSubtitle(config, this.$store.game.stages, this.state());
  },

  /** Sets won per seat (`"2–1"`) for the scoreboard tally; blank without sets or before config loads. */
  setsTally(this: FiveOhOnePlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    return setScoreText(config, this.state(), this.$store.game.seats);
  },

  /** Leg bars to draw for the current set; 0 before config loads. */
  legsToWin(this: FiveOhOnePlayContext): number {
    const config = this.$store.game.configSnapshot;
    return config ? legBarCount(config, this.state()) : 0;
  },

  isSpeed(this: FiveOhOnePlayContext): boolean {
    const config = this.$store.game.configSnapshot;
    return !!config && isSpeedFiveOhOne(config);
  },

  isMasterOut(this: FiveOhOnePlayContext): boolean {
    return rulesFor(this).outRule === "MASTER_OUT";
  },

  remainingLabel(this: FiveOhOnePlayContext): string {
    return formatRemaining(this.$store.game.timerRemainingMs);
  },
};
