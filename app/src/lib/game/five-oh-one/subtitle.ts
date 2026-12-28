import {
  fiveOhOneRaceLabel,
  matchFormatOf,
  matchPositionOf,
  raceTarget,
} from "@modules/game/match-format.module";
import { joinSubtitle } from "../play-subtitle";
import type { FiveOhOneAnySnapshot } from "@lib/types";
import type { FiveOhOneState, StageFact } from "@modules/types";

/** What the open set adds to the subtitle: sudden death, or the deciding set of a match with more than one. */
function matchFlag(state: FiveOhOneState | null, singleSet: boolean): string {
  if (!state) return "";
  if (state.suddenDeath) return "SUDDEN DEATH";
  return state.decidingSet && !singleSet ? "DECIDING SET" : "";
}

/** Play-header subtitle: `SET k · LEG n · FIRST TO S SETS`, or `LEG n · FIRST TO N` without sets, plus `SUDDEN DEATH` / `DECIDING SET` (never for a single-set format). Speed 501 reads `LEG n · 10 MIN`. */
export function fiveOhOneSubtitle(
  config: FiveOhOneAnySnapshot,
  stages: readonly StageFact[],
  state: FiveOhOneState | null,
): string {
  const position = matchPositionOf(stages);
  const format = matchFormatOf(config);
  const singleSet = format.sets !== null && raceTarget(format.sets) === 1;
  return joinSubtitle([
    position.set === null ? "" : `SET ${position.set}`,
    `LEG ${position.leg}`,
    fiveOhOneRaceLabel(config).toUpperCase(),
    matchFlag(state, singleSet),
  ]);
}
