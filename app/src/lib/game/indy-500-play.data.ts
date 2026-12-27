import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  numberBullMissBoardPlay,
  seatRaceResults,
} from "@lib/game/seat-race-play";
import {
  indy500LastVisitLabel,
  indy500SeatResult,
} from "@lib/game/indy-500-seats";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import { isEitherBull } from "@modules/game/board-progression.module";
import type { RulesetVersionKey } from "@lib/types";
import type { Indy500SeatState, Indy500State } from "@modules/types";
import type {
  GamePreviewSegment,
  Indy500PlayContext,
  Indy500ResultsSnapshot,
} from "./types";
import {
  Indy500Engine,
  foldIndy500State,
  indy500RulesOf,
} from "@modules/game/indy-500.engine.module";

const GAME_TYPE_KEY = "INDY_500";
const RULESET_VERSION_KEY: RulesetVersionKey = "INDY_500_V1";

type IndyLabel = "total" | "visit" | "pit" | "last";

/** `indy500Play`'s seat readouts; each reads its instance through `this`. */
const indy500PlayReadouts = {
  state(this: Indy500PlayContext): Indy500State | null {
    const { configSnapshot, stages, turns } = this.$store.game;
    return configSnapshot
      ? foldIndy500State({ stages, turns }, configSnapshot)
      : null;
  },

  /** Play-header subtitle: the exact target and the pit-stop interval. */
  subtitle(this: Indy500PlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    const { target, pitInterval } = indy500RulesOf(config);
    return joinSubtitle([`Exactly ${target}`, `Pit stop every ${pitInterval}`]);
  },

  /**
   * Total toward the target; the open visit's game points (`—` before a dart);
   * the pit stop target (`Bull`, `D20`) while one is owed, else `Clear`; the last visit's result.
   */
  ...seatLabelReadouts<Indy500PlayContext, Indy500SeatState, IndyLabel>({
    total: (seat) => String(seat.total),
    visit: (seat) => (seat.dartsInVisit > 0 ? String(seat.openPoints) : "—"),
    pit: (seat, context) => {
      const config = context.$store.game.configSnapshot;
      if (!seat.owed || !config) return "Clear";
      const { pitStop } = indy500RulesOf(config);
      return pitStop === "BULL" ? "Bull" : `D${pitStop}`;
    },
    last: (seat, context) => {
      const { configSnapshot, turns } = context.$store.game;
      return configSnapshot
        ? indy500LastVisitLabel(turns, configSnapshot, seat.participantRef)
        : "";
    },
  }),

  /** The open (or last) visit's darts: a bull or a scoring dart is a hit. */
  previewSegments(this: Indy500PlayContext): GamePreviewSegment[] {
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) => (dart.score > 0 || isEitherBull(dart) ? "hit" : "miss"),
    );
  },
};

export function indy500Play() {
  return {
    ...numberBullMissBoardPlay<Indy500Engine, Indy500ResultsSnapshot>({
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      settingsVersionKey: "INDY_500_V2",
      isEngine: (engine): engine is Indy500Engine =>
        engine instanceof Indy500Engine,
    }),
    ...indy500PlayReadouts,
    ...seatRaceResults(indy500SeatResult),
  };
}
