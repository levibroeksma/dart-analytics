import {
  clockProgressParts,
  clockTitle,
  hasClockLives,
  showsReachedRow,
} from "@lib/game/around-the-clock-labels";
import { joinSubtitle } from "@lib/game/play-subtitle";
import type { AroundTheClockPlayContext } from "./types";

/** What the Around the Clock play header shows, and which rows its variant brings. */
export const aroundTheClockHeader = {
  hasLives(this: AroundTheClockPlayContext): boolean {
    const config = this.$store.game.configSnapshot;
    return config !== null && hasClockLives(config);
  },

  /** Whether the results show how far each seat got: a match one seat can leave unfinished. */
  showsReached(this: AroundTheClockPlayContext): boolean {
    const config = this.$store.game.configSnapshot;
    return config !== null && !this.hasLives() && showsReachedRow(config);
  },

  laps(this: AroundTheClockPlayContext): number {
    return this.activeSeatState()?.laps ?? 0;
  },

  /** Play-header title: the variant's name, Nine Lives when lives are on, else the game's own. */
  title(this: AroundTheClockPlayContext): string {
    const config = this.$store.game.configSnapshot;
    return config ? clockTitle(config) : "Around the Clock";
  },

  /**
   * Play-header subtitle: where the active seat stands, uppercase
   * (`LAP 2 · 1 → 20`, `SEGMENT 3 OF 10`, `TIEBREAK`). Blank before config
   * loads.
   */
  subtitle(this: AroundTheClockPlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    return joinSubtitle(
      clockProgressParts(config, this.activeSeatState()).map((part) =>
        part.toUpperCase(),
      ),
    );
  },
};
