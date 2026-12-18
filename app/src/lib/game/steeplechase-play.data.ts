import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  numberBullMissBoardPlay,
  seatRaceResults,
  storeFoldedState,
} from "@lib/game/seat-race-play";
import {
  steeplechaseReachedLabel,
  steeplechaseSeatResult,
  steeplechaseStandings,
} from "@lib/game/steeplechase-seats";
import type { SteeplechaseSeatState } from "@modules/types";
import type {
  GamePreviewSegment,
  SteeplechasePlayContext,
  SteeplechaseResultsSnapshot,
  SteeplechaseStanding,
} from "./types";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { activeSeatState } from "@modules/game/seat-state.module";
import {
  STEEPLECHASE_COURSE,
  STEEPLECHASE_STALL_LIMIT,
  SteeplechaseEngine,
  clearingZone,
  foldSteeplechaseState,
} from "@modules/game/steeplechase.engine.module";

const CLEARS_WITH = {
  INNER_BULL: "Inner bull finishes",
  TREBLE: "Fence · treble clears",
  INNER_SINGLE: "Inner single clears",
} as const;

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
    return seat ? CLEARS_WITH[clearingZone(seat.target)] : "";
  },

  /** The thrower's course cell at `index`: `cleared`, `current` or `ahead`; `loading` before the state folds. */
  courseCell(this: SteeplechasePlayContext, index: number): string {
    const seat = activeOf(this);
    if (!seat) return "loading";
    if (index < seat.cleared) return "cleared";
    return index === seat.position ? "current" : "ahead";
  },

  /** Each seat's segment, strikes on it (`1/3`, `Out` once fallen) and segments cleared of 21. */
  ...seatLabelReadouts<
    SteeplechasePlayContext,
    SteeplechaseSeatState,
    "target" | "strikes" | "cleared"
  >({
    target: (seat) => steeplechaseReachedLabel(seat),
    strikes: (seat) =>
      seat.status === "OUT"
        ? "Out"
        : `${seat.stalls}/${STEEPLECHASE_STALL_LIMIT}`,
    cleared: (seat) => `${seat.cleared}/${STEEPLECHASE_COURSE.length}`,
  }),

  /** The open (or last) visit's darts: a closed visit's last dart in its number's clearing zone is the clear. */
  previewSegments(this: SteeplechasePlayContext): GamePreviewSegment[] {
    const { turns } = this.$store.game;
    const last = turns.at(-1);
    return playPreviewSegments(turns, this.hiddenTurnKey, (dart, index) =>
      last?.completedAt != null &&
      index === last.darts.length - 1 &&
      dart.hitTargetNumber !== null &&
      dart.hitZoneKey === clearingZone(dart.hitTargetNumber)
        ? "hit"
        : "miss",
    );
  },

  /** Final standings, furthest first; empty before results. */
  standings(this: SteeplechasePlayContext): SteeplechaseStanding[] {
    return steeplechaseStandings(
      this.resultsSnapshot?.seats ?? [],
      this.$store.game.seats.map((seat) => seat.displayName),
    );
  },
};

export function steeplechasePlay() {
  return {
    ...numberBullMissBoardPlay<SteeplechaseEngine, SteeplechaseResultsSnapshot>(
      {
        gameTypeKey: "STEEPLECHASE",
        rulesetVersionKey: "STEEPLECHASE_V1",
        isEngine: (engine): engine is SteeplechaseEngine =>
          engine instanceof SteeplechaseEngine,
      },
    ),
    ...steeplechasePlayReadouts,
    ...seatRaceResults(steeplechaseSeatResult),
  };
}
