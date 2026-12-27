import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  steeplechaseReachedLabel,
  steeplechaseSeatResult,
  steeplechaseStandings,
} from "@lib/game/steeplechase-seats";
import type { SteeplechaseSeatState } from "@modules/types";
import type { GamePreviewSegment, SteeplechasePlayContext } from "./types";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import type { SteeplechaseV2Snapshot } from "@lib/types";
import { BULL_TARGET_NUMBER } from "@modules/game/board-progression.module";
import { activeSeatState } from "@modules/game/seat-state.module";
import {
  STEEPLECHASE_COURSE,
  SteeplechaseEngine,
  clearingZones,
  foldSteeplechaseState,
  isSteeplechaseFence,
  steeplechaseRulesOf,
} from "@modules/game/steeplechase.engine.module";

/** What clears `target` under the config's rules, as the target card says it. */
function clearsWith(target: number, rules: SteeplechaseV2Snapshot): string {
  if (target === BULL_TARGET_NUMBER)
    return rules.finish === "INNER_BULL"
      ? "Inner bull finishes"
      : "Either bull finishes";
  if (isSteeplechaseFence(target, rules)) return "Fence · treble clears";
  return rules.clearWith === "INNER_SINGLE"
    ? "Inner single clears"
    : "Any single clears";
}

function activeOf(
  context: SteeplechasePlayContext,
): SteeplechaseSeatState | null {
  const state = context.state();
  return state ? activeSeatState(state) : null;
}

/** `steeplechasePlay`'s readouts; each reads its instance through `this`. */
const steeplechasePlayReadouts = {
  state: storeFoldedState(foldSteeplechaseState),

  /** Play-header subtitle: seats still in, and how many fell. */
  subtitle(this: SteeplechasePlayContext): string {
    const seats = this.state()?.seats ?? [];
    const out = seats.filter((seat) => seat.status === "OUT").length;
    if (seats.length === 0) return "";
    return out === 0
      ? `${seats.length} running`
      : `${seats.length - out} running · ${out} out`;
  },

  /** What clears the thrower's segment: `Inner single clears`, `Fence · treble clears`, `Inner bull finishes`. */
  targetCaption(this: SteeplechasePlayContext): string {
    const seat = activeOf(this);
    const config = this.$store.game.configSnapshot;
    return seat && config
      ? clearsWith(seat.target, steeplechaseRulesOf(config))
      : "";
  },

  /** The thrower's course cell at `index`: `cleared`, `current` or `ahead`; `loading` before the state folds. */
  courseCell(this: SteeplechasePlayContext, index: number): string {
    const seat = activeOf(this);
    if (!seat) return "loading";
    if (index < seat.cleared) return "cleared";
    return index === seat.position ? "current" : "ahead";
  },

  /** Whether the course's segment at `index` is a fence under the chosen settings. */
  courseFence(this: SteeplechasePlayContext, index: number): boolean {
    const config = this.$store.game.configSnapshot;
    return (
      !!config &&
      isSteeplechaseFence(
        STEEPLECHASE_COURSE[index],
        steeplechaseRulesOf(config),
      )
    );
  },

  /** Each seat's segment, strikes on it (`1/3`, `Out` once fallen) and segments cleared of 21. */
  ...seatLabelReadouts<
    SteeplechasePlayContext,
    SteeplechaseSeatState,
    "target" | "strikes" | "cleared"
  >({
    target: (seat) => steeplechaseReachedLabel(seat),
    strikes: (seat, { $store: { game } }) =>
      seat.status === "OUT"
        ? "Out"
        : `${seat.stalls}/${steeplechaseRulesOf(game.configSnapshot!).visitsPerNumber}`,
    cleared: (seat) => `${seat.cleared}/${STEEPLECHASE_COURSE.length}`,
  }),

  /** The open (or last) visit's darts: a closed visit's last dart that clears its number is the clear. */
  previewSegments(this: SteeplechasePlayContext): GamePreviewSegment[] {
    const { configSnapshot, turns } = this.$store.game;
    const last = turns.at(-1);
    return playPreviewSegments(turns, this.hiddenTurnKey, (dart, index) =>
      last?.completedAt != null &&
      index === last.darts.length - 1 &&
      dart.hitTargetNumber !== null &&
      clearingZones(
        dart.hitTargetNumber,
        steeplechaseRulesOf(configSnapshot!),
      ).includes(dart.hitZoneKey)
        ? "hit"
        : "miss",
    );
  },

  /** Final standings, furthest first; empty before results. */
  standings: storedStandings(steeplechaseStandings),
};

export function steeplechasePlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "STEEPLECHASE",
      rulesetVersionKey: "STEEPLECHASE_V1",
      settingsVersionKey: "STEEPLECHASE_V2",
      isEngine: (engine): engine is SteeplechaseEngine =>
        engine instanceof SteeplechaseEngine,
      seatResult: steeplechaseSeatResult,
    },
    steeplechasePlayReadouts,
  );
}
