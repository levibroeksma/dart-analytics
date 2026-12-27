import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import { goldHuntSeatResult } from "@lib/game/gold-hunt-seats";
import { joinSubtitle } from "@lib/game/play-subtitle";
import { inExtraRounds } from "@modules/game/visit-points-kernel.module";
import type {
  GoldHuntSnapshot,
  GoldHuntV2Snapshot,
  RulesetVersionKey,
  Seated,
} from "@lib/types";
import type { GoldHuntSeatState } from "@modules/types";
import type { GoldHuntPlayContext } from "./types";
import {
  GOLD_HUNT_TARGET,
  GoldHuntEngine,
  foldGoldHuntState,
} from "@modules/game/gold-hunt.engine.module";

const GAME_TYPE_KEY = "GOLD_HUNT";
const RULESET_VERSION_KEY: RulesetVersionKey = "GOLD_HUNT_V1";

type GoldHuntLabel = "gold" | "running" | "wraps" | "round";

/** `goldHuntPlay`'s seat readouts; each reads its instance through `this`. */
const goldHuntPlayReadouts = {
  state: storeFoldedState(foldGoldHuntState),

  /** Play-header subtitle: `Exactly 181 · 10 rounds`; blank before config loads. */
  subtitle(this: GoldHuntPlayContext): string {
    const config = this.$store.game.configSnapshot;
    return config
      ? joinSubtitle([`Exactly ${GOLD_HUNT_TARGET}`, `${config.rounds} rounds`])
      : "";
  },

  /** Gold, the running score, wraps past 181, and the seat's round (`3/10`, `Extra` once equal gold is played off). */
  ...seatLabelReadouts<GoldHuntPlayContext, GoldHuntSeatState, GoldHuntLabel>({
    gold: (seat) => String(seat.gold),
    running: (seat) => String(seat.running),
    wraps: (seat) => String(seat.wraps),
    round: (seat, context) => {
      const rounds = context.$store.game.configSnapshot?.rounds ?? 0;
      const state = context.state();
      if (state && inExtraRounds(state, rounds)) return "Extra";
      return `${Math.min(seat.visits + 1, rounds)}/${rounds}`;
    },
  }),
};

export function goldHuntPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      settingsVersionKey: "GOLD_HUNT_V2",
      isEngine: (engine): engine is GoldHuntEngine =>
        engine instanceof GoldHuntEngine,
      wire: (prior: Seated<GoldHuntSnapshot | GoldHuntV2Snapshot>) => ({
        rounds: prior.rounds,
      }),
      previewHit: (dart) => dart.score > 0,
      seatResult: goldHuntSeatResult,
      noWinner: "Draw",
    },
    goldHuntPlayReadouts,
  );
}
