import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import { hareAndHoundsSeatResult } from "@lib/game/hare-and-hounds-seats";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import type { RulesetVersionKey } from "@lib/types";
import type { HareAndHoundsState } from "@modules/types";
import type { GamePreviewSegment, HareAndHoundsPlayContext } from "./types";
import {
  HareAndHoundsEngine,
  foldHareAndHoundsState,
} from "@modules/game/hare-and-hounds.engine.module";

const GAME_TYPE_KEY = "HARE_AND_HOUNDS";
const RULESET_VERSION_KEY: RulesetVersionKey = "HARE_AND_HOUNDS_V1";

type ChaseLabel = "aim" | "role" | "steps" | "gap";

/** The Hound's distance behind the Hare in ring steps (0 once caught). */
function gap(state: HareAndHoundsState): number {
  const hare = state.seats.find((seat) => seat.role === "HARE");
  const hound = state.seats.find((seat) => seat.role === "HOUND");
  if (!hare || !hound) return 0;
  return Math.max(0, hare.steps - (hound.steps - 1));
}

/** The state folded from the turns before the last one, so a closed visit still shows what it aimed at. */
function stateBefore(context: HareAndHoundsPlayContext) {
  const { configSnapshot, stages, turns } = context.$store.game;
  return configSnapshot
    ? foldHareAndHoundsState(
        { stages, turns: turns.slice(0, -1) },
        configSnapshot,
      )
    : null;
}

/** `hareAndHoundsPlay`'s seat readouts; each reads its instance through `this`. */
const hareAndHoundsPlayReadouts = {
  state: storeFoldedState(foldHareAndHoundsState),

  /** Play-header subtitle: `HARE YOU · GAP 1`; blank before config loads. */
  subtitle(this: HareAndHoundsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    const hareRef = state.seats.find(
      (seat) => seat.role === "HARE",
    )?.participantRef;
    const hare = this.$store.game.seats.find(
      (seat) => seat.participantRef === hareRef,
    );
    return joinSubtitle([
      hare ? `HARE ${hare.displayName.toUpperCase()}` : "",
      `GAP ${gap(state)}`,
    ]);
  },

  /** The number the seat aims at this visit, its role, steps taken and the chase gap. */
  ...seatLabelReadouts<
    HareAndHoundsPlayContext,
    HareAndHoundsState["seats"][number],
    ChaseLabel
  >({
    aim: (seat) => String(seat.aim),
    role: (seat) => (seat.role === "HARE" ? "Hare" : "Hound"),
    steps: (seat) => String(seat.steps),
    gap: (_seat, context) => {
      const state = context.state();
      return state ? String(gap(state)) : "";
    },
  }),

  /** The open (or last) visit's darts: a dart in the number the visit aimed at is a hit. */
  previewSegments(this: HareAndHoundsPlayContext): GamePreviewSegment[] {
    const thrower = this.$store.game.turns.at(-1)?.participantRef;
    const aim = stateBefore(this)?.seats.find(
      (seat) => seat.participantRef === thrower,
    )?.aim;
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) =>
        dart.hitZoneKey !== "MISS" && dart.hitTargetNumber === aim
          ? "hit"
          : "miss",
    );
  },
};

export function hareAndHoundsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      isEngine: (engine): engine is HareAndHoundsEngine =>
        engine instanceof HareAndHoundsEngine,
      seatResult: hareAndHoundsSeatResult,
    },
    hareAndHoundsPlayReadouts,
  );
}
