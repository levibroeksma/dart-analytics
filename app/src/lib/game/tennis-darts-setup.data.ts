import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { TENNIS_DARTS_SET_OPTIONS } from "@lib/game/rulesets/types";
import type { TennisDartsSetupContext } from "@lib/types";

/** The match length a Tennis Darts game starts on (`tennis-darts.md` §Config & presets). */
const TENNIS_DARTS_DEFAULT_SETS = "1";

/** The chosen match length as a config value, the default when the choice is not one of 1, 3 or 5. */
export function tennisSetsOf(choice: string): 1 | 3 | 5 {
  const sets = Number(choice);
  return (
    TENNIS_DARTS_SET_OPTIONS.find((option) => option === sets) ??
    TENNIS_DARTS_SET_OPTIONS[0]
  );
}

/**
 * Tennis Darts setup controller: one guest; the seat picked to throw first
 * (the opening throw's winner) serves the first game; the match length
 * (best of 1, 3 or 5 sets) is sent as `sets`.
 */
export function tennisDartsSetup() {
  return {
    ...createGuestRequiredSetupController<TennisDartsSetupContext>({
      gameTypeKey: "TENNIS_DARTS",
      rulesetVersionKey: "TENNIS_DARTS_V1",
      playHref: "/games/tennis-darts/play",
      label: "Tennis Darts",
      configOverrides: (ctx) => ({ sets: tennisSetsOf(ctx.sets) }),
    }),
    sets: TENNIS_DARTS_DEFAULT_SETS,
  };
}
