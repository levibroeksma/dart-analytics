import { tennisMatchSetup } from "@lib/game/tennis-darts-setup.data";

/** Aces setup controller (`aces.md` §Config & presets): the tennis match setup, one guest, the opening throw's winner serving first, 1, 3 or 5 sets. */
export function acesSetup() {
  return tennisMatchSetup({
    gameTypeKey: "ACES",
    rulesetVersionKey: "ACES_V1",
    slug: "aces",
    label: "Aces",
  });
}
