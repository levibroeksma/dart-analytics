import { x01RulesOf } from "@modules/game/x01-rules.module";
import type {
  CountdownConfig,
  FiveOhOneAnySnapshot,
  FiveOhOnePlayContext,
} from "@lib/types";
import type { X01Rules } from "@modules/types";

/** The darts a full visit holds. */
export function visitDarts(context: FiveOhOnePlayContext): number {
  return context.$store.game.configSnapshot?.maxDartsPerTurn ?? 3;
}

/** The session's in and out rules; the standard ones before the config loads. */
export function rulesFor(context: FiveOhOnePlayContext): X01Rules {
  return x01RulesOf(context.$store.game.configSnapshot ?? {});
}

/** The config's clock, in the shape `play-countdown.ts` reads; only Speed 501 has one. */
export function countdownConfigOf(
  config: FiveOhOneAnySnapshot,
): CountdownConfig {
  return "durationType" in config
    ? {
        durationType: config.durationType,
        durationValue: config.durationValue,
      }
    : { durationType: "MATCH", durationValue: null };
}
