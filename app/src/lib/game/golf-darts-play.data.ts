import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import { golfDartsSeatResult } from "@lib/game/golf-darts-seats";
import { playCommitDart, playPreviewSegments } from "@lib/game/play-lifecycle";
import { activeSeatState } from "@modules/game/seat-state.module";
import type { RulesetVersionKey } from "@lib/types";
import type {
  DartObservation,
  GolfDartsAction,
  GolfDartsSeatState,
} from "@modules/types";
import type { GamePreviewSegment, GolfDartsPlayContext } from "./types";
import {
  GOLF_DARTS_HOLES,
  GolfDartsEngine,
  foldGolfDartsState,
  golfHoleOf,
} from "@modules/game/golf-darts.engine.module";

const GAME_TYPE_KEY = "GOLF_DARTS";
const RULESET_VERSION_KEY: RulesetVersionKey = "GOLF_DARTS_V1";

const STOP: GolfDartsAction = { kind: "STOP" };

type GolfLabel = "strokes" | "hole" | "counting" | "last";

/** `golfDartsPlay`'s seat readouts; each reads its instance through `this`. */
const golfDartsPlayReadouts = {
  state: storeFoldedState(foldGolfDartsState),

  /** Play-header subtitle: `9 holes · Lowest wins`, `Playoff · Hole 1` once a tie is being played off; blank before config loads. */
  subtitle(this: GolfDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    return state.playoff
      ? "Playoff · Hole 1"
      : `${GOLF_DARTS_HOLES} holes · Lowest wins`;
  },

  /** Nine-hole strokes, the hole (`4/9`, `Playoff`), what the open visit's last dart would bank (`—` before a dart) and the last closed hole's strokes. */
  ...seatLabelReadouts<GolfDartsPlayContext, GolfDartsSeatState, GolfLabel>({
    strokes: (seat) => String(seat.strokes),
    hole: (seat) =>
      seat.visits >= GOLF_DARTS_HOLES
        ? "Playoff"
        : `${seat.hole}/${GOLF_DARTS_HOLES}`,
    counting: (seat) => (seat.counting === null ? "—" : String(seat.counting)),
    last: (seat) => String(seat.holeStrokes.at(-1) ?? "—"),
  }),

  /** The open (or last) visit's darts: a dart in its hole's number is a hit. */
  previewSegments(this: GolfDartsPlayContext): GamePreviewSegment[] {
    const turns = this.$store.game.turns;
    const thrower = turns.at(-1)?.participantRef;
    const visitIndex =
      turns.filter((turn) => turn.participantRef === thrower).length - 1;
    const hole = golfHoleOf(visitIndex, GOLF_DARTS_HOLES);
    return playPreviewSegments(turns, this.hiddenTurnKey, (dart) =>
      dart.hitTargetNumber === hole ? "hit" : "miss",
    );
  },

  /** Stop is open once the active seat's visit holds a dart. */
  canStop(this: GolfDartsPlayContext): boolean {
    const state = this.state();
    if (this.finished || !state) return false;
    return activeSeatState(state).dartsInVisit > 0;
  },

  /** Stops the open visit: its last dart decides the hole. The engine takes `STOP` through `record`, as a dart. */
  async stop(this: GolfDartsPlayContext) {
    if (!this.canStop()) return;
    await playCommitDart(this, STOP as unknown as DartObservation);
  },
};

export function golfDartsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      isEngine: (engine): engine is GolfDartsEngine =>
        engine instanceof GolfDartsEngine,
      seatResult: golfDartsSeatResult,
    },
    golfDartsPlayReadouts,
  );
}
