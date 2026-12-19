import { durationSetupController } from "@lib/game/duration-setup.data";
import { clampTuodDuration } from "@lib/game/tuod-duration";
import type { TuodDurationType } from "./types";

const FALLBACK_DURATION: Record<TuodDurationType, number> = {
  ROUNDS: 10,
  MINUTES: 10,
};

export function tuodSetup() {
  return durationSetupController<TuodDurationType>({
    gameTypeKey: "TUOD",
    rulesetVersionKey: "TUOD_V1",
    playHref: "/games/tuod/play",
    fallback: FALLBACK_DURATION,
    clamp: clampTuodDuration,
  });
}
