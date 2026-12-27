import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  stopKeyActions,
  storeFoldedState,
} from "@lib/game/seat-race-play";
import { golfDartsSeatResult } from "@lib/game/golf-darts-seats";
import { activeSeatState } from "@modules/game/seat-state.module";
import type {
  GolfDartsSnapshot,
  GolfDartsV2Snapshot,
  Seated,
} from "@lib/types";
import type {
  GolfDartsAction,
  GolfDartsSeatState,
  GolfDartsState,
} from "@modules/types";
import type { GolfDartsPlayContext } from "./types";
import {
  GolfDartsEngine,
  foldGolfDartsState,
  golfHoleOf,
} from "@modules/game/golf-darts.engine.module";

const GAME_TYPE_KEY = "GOLF_DARTS";
const VERSIONS = {
  rulesetVersionKey: "GOLF_DARTS_V1",
  settingsVersionKey: "GOLF_DARTS_V2",
} as const;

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
      : `${state.seats[0].holes} holes · Lowest wins`;
  },

  /** The round's strokes, the hole (`4/9`, `Playoff`), what the open visit's last dart would bank (`—` before a dart) and the last closed hole's strokes. */
  ...seatLabelReadouts<GolfDartsPlayContext, GolfDartsSeatState, GolfLabel>({
    strokes: (seat) => String(seat.strokes),
    hole: (seat) =>
      seat.visits >= seat.holes ? "Playoff" : `${seat.hole}/${seat.holes}`,
    counting: (seat) => (seat.counting === null ? "—" : String(seat.counting)),
    last: (seat) => String(seat.holeStrokes.at(-1) ?? "—"),
  }),

  /** The Stop key: open once the active seat's visit holds a dart; the engine takes `STOP` through `record`, as a dart. */
  ...stopKeyActions<GolfDartsState>(
    STOP,
    (state) => activeSeatState(state).dartsInVisit > 0,
  ),
};

export function golfDartsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: GAME_TYPE_KEY,
      ...VERSIONS,
      isEngine: (engine): engine is GolfDartsEngine =>
        engine instanceof GolfDartsEngine,
      previewHit: (
        dart,
        config: Seated<GolfDartsSnapshot | GolfDartsV2Snapshot> | null,
        visitIndex,
      ) =>
        config !== null &&
        dart.hitTargetNumber === golfHoleOf(visitIndex, config.holes),
      seatResult: golfDartsSeatResult,
    },
    golfDartsPlayReadouts,
  );
}
