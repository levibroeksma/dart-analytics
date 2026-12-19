import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { TENNIS_DARTS_SET_OPTIONS } from "@lib/game/rulesets/types";
import type { TennisDartsSetupContext } from "@lib/types";

/** The match length a tennis match (Tennis Darts, Aces) starts on (`tennis-darts.md` §Config & presets). */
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
 * A tennis match setup controller (Tennis Darts, Aces): one guest; the seat
 * picked to throw first (the opening throw's winner) serves the first game;
 * the match length (best of 1, 3 or 5 sets) is sent as `sets`.
 */
export function tennisMatchSetup(game: {
  gameTypeKey: "TENNIS_DARTS" | "ACES";
  slug: string;
  label: string;
}) {
  return {
    ...createGuestRequiredSetupController<TennisDartsSetupContext>({
      gameTypeKey: game.gameTypeKey,
      rulesetVersionKey: `${game.gameTypeKey}_V1`,
      playHref: `/games/${game.slug}/play`,
      label: game.label,
      configOverrides: (ctx) => ({ sets: tennisSetsOf(ctx.sets) }),
    }),
    sets: TENNIS_DARTS_DEFAULT_SETS,
  };
}

/** Tennis Darts setup controller. */
export function tennisDartsSetup() {
  return tennisMatchSetup({
    gameTypeKey: "TENNIS_DARTS",
    slug: "tennis-darts",
    label: "Tennis Darts",
  });
}
