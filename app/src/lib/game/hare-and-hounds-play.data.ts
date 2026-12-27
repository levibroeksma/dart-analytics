import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import { hareAndHoundsSeatResult } from "@lib/game/hare-and-hounds-seats";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import type { HareAndHoundsState } from "@modules/types";
import type { GamePreviewSegment, HareAndHoundsPlayContext } from "./types";
import {
  HareAndHoundsEngine,
  foldHareAndHoundsState,
  hareAndHoundsRulesOf,
  houndStepsBehind,
  movesOn,
} from "@modules/game/hare-and-hounds.engine.module";

const GAME_TYPE_KEY = "HARE_AND_HOUNDS";
const VERSIONS = {
  rulesetVersionKey: "HARE_AND_HOUNDS_V1",
  settingsVersionKey: "HARE_AND_HOUNDS_V2",
} as const;

type ChaseLabel = "aim" | "role" | "steps" | "gap";

/** The Hound's distance behind the Hare in ring steps (0 once caught); blank before config loads. */
function gap(context: HareAndHoundsPlayContext): string {
  const state = context.state();
  const config = context.$store.game.configSnapshot;
  if (!state || !config) return "";
  const hare = state.seats.find((seat) => seat.role === "HARE");
  const hound = state.seats.find((seat) => seat.role === "HOUND");
  if (!hare || !hound) return "0";
  const behind = houndStepsBehind(config);
  return String(Math.max(0, hare.steps - (hound.steps - behind)));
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
      `GAP ${gap(this)}`,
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
    gap: (_seat, context) => gap(context),
  }),

  /** The open (or last) visit's darts: a dart that moves its seat on is a hit. */
  previewSegments(this: HareAndHoundsPlayContext): GamePreviewSegment[] {
    const { configSnapshot, turns } = this.$store.game;
    const moveOnWith = configSnapshot
      ? hareAndHoundsRulesOf(configSnapshot).moveOnWith
      : "ANY_RING";
    const thrower = turns.at(-1)?.participantRef;
    const aim = stateBefore(this)?.seats.find(
      (seat) => seat.participantRef === thrower,
    )?.aim;
    return playPreviewSegments(turns, this.hiddenTurnKey, (dart) =>
      aim !== undefined && movesOn(dart, aim, moveOnWith) ? "hit" : "miss",
    );
  },
};

export function hareAndHoundsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: GAME_TYPE_KEY,
      ...VERSIONS,
      isEngine: (engine): engine is HareAndHoundsEngine =>
        engine instanceof HareAndHoundsEngine,
      seatResult: hareAndHoundsSeatResult,
    },
    hareAndHoundsPlayReadouts,
  );
}
