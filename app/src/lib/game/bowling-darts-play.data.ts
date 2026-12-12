import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import { bowlingDartsSeatResult } from "@lib/game/bowling-darts-seats";
import { joinSubtitle } from "@lib/game/play-subtitle";
import type { Seated, BowlingDartsSnapshot } from "@lib/types";
import type { BowlingDartsSeatState } from "@modules/types";
import type { BowlingDartsPlayContext } from "./types";
import {
  BOWLING_DARTS_FRAMES,
  BowlingDartsEngine,
  foldBowlingDartsState,
} from "@modules/game/bowling-darts.engine.module";

type BowlingLabel = "total" | "frame" | "standing" | "last";

/** `bowlingDartsPlay`'s seat readouts; each reads its instance through `this`. */
const bowlingDartsPlayReadouts = {
  state: storeFoldedState(foldBowlingDartsState),

  /** Play-header subtitle: `Alley 17 · 10 frames`, `Alley 17 · Tie-break` once a tie is being thrown off; blank before config loads. */
  subtitle(this: BowlingDartsPlayContext): string {
    const state = this.state();
    const alley = this.$store.game.configSnapshot?.alleyNumber;
    if (!state || alley === undefined) return "";
    return joinSubtitle([
      `Alley ${alley}`,
      state.playoff ? "Tie-break" : `${BOWLING_DARTS_FRAMES} frames`,
    ]);
  },

  /** Running total, the frame (`4/10`, `Tie-break`), the pins standing in the open rack and the last closed frame's marks. */
  ...seatLabelReadouts<
    BowlingDartsPlayContext,
    BowlingDartsSeatState,
    BowlingLabel
  >({
    total: (seat) => String(seat.total),
    frame: (seat) =>
      seat.frame > BOWLING_DARTS_FRAMES
        ? "Tie-break"
        : `${seat.frame}/${BOWLING_DARTS_FRAMES}`,
    standing: (seat) => String(seat.standing),
    last: (seat) => seat.frames.at(-1)?.marks.join(" ") ?? "—",
  }),
};

export function bowlingDartsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "BOWLING_DARTS",
      rulesetVersionKey: "BOWLING_DARTS_V1",
      isEngine: (engine): engine is BowlingDartsEngine =>
        engine instanceof BowlingDartsEngine,
      wire: (prior: Seated<BowlingDartsSnapshot>) => ({
        alley_number: prior.alleyNumber,
      }),
      previewHit: (dart, config) =>
        dart.hitTargetNumber === config?.alleyNumber,
      seatResult: bowlingDartsSeatResult,
    },
    bowlingDartsPlayReadouts,
  );
}
