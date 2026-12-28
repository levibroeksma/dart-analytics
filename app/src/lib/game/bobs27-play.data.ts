import {
  bobs27Results,
  bobs27ResultsTitle,
  bobs27TargetOf,
} from "@lib/game/bobs27-results";
import { doublesPath } from "@modules/game/board-progression.module";
import {
  doublesPathObservation,
  doublesPathPreviewSegments,
  doublesPathTargetLabel,
} from "@lib/game/doubles-path-play";
import {
  activeSeatStateOf,
  seatLabelReadouts,
  seatReadouts,
} from "@lib/game/play-screen.data";
import { dictatedBotPlay, targetTapActions } from "@lib/game/target-play";
import { timedBoardPlay } from "@lib/game/timed-board-play";
import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import type { Bobs27Snapshot } from "@lib/types";
import type { Bobs27SeatState, Bobs27State } from "@modules/types";
import type {
  Bobs27PlayContext,
  Bobs27PreviewSegment,
  Bobs27ResultsSnapshot,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// both Bob's 27 engine factories so the registry can resolve this page's
// own keys.
import {
  Bobs27Engine,
  foldBobs27State,
} from "@modules/game/bobs27.engine.module";

/** `bobs27Play`'s methods; each reads its instance through `this`. */
const bobs27PlayMethods = {
  /** Play-header subtitle: `ROUND 4 OF 21` along the doubles path; blank before config loads. */
  subtitle(this: Bobs27PlayContext): string {
    const seat = activeSeatStateOf(this.state());
    if (!seat) return "";
    const rounds = doublesPath().length;
    return `ROUND ${Math.min(seat.targetIndex + 1, rounds)} OF ${rounds}`;
  },

  ...seatLabelReadouts<Bobs27PlayContext, Bobs27SeatState, "currentTarget">({
    currentTarget: (seat) => doublesPathTargetLabel(bobs27TargetOf(seat)),
  }),

  ...seatReadouts<Bobs27PlayContext, Bobs27SeatState, "currentScore">({
    currentScore: (seat) => String(seat.score),
  }),

  previewSegments(this: Bobs27PlayContext): Bobs27PreviewSegment[] {
    return doublesPathPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
    );
  },

  /** The recreational tap row: a hit or miss on the current double. */
  ...targetTapActions(bobs27TargetOf, doublesPathObservation),

  uploadAndCompleteSession(this: Bobs27PlayContext): Promise<void> {
    return playUploadAndCompleteSession(this, (finalState) =>
      bobs27Results(finalState, this.$store.game.turns),
    );
  },

  resultsTitle(this: Bobs27PlayContext): string {
    return bobs27ResultsTitle(
      this.resultsSnapshot,
      this.$store.game.seats,
      this.$store.game.configSnapshot?.mode,
    );
  },
};

/** The Bob's 27 play page; Play Again resends Easy's mode, the one setting its versions carry. */
export function bobs27Play() {
  return {
    ...timedBoardPlay<
      Bobs27Snapshot,
      Bobs27Engine,
      Bobs27State,
      Bobs27ResultsSnapshot
    >({
      gameTypeKey: "BOBS27",
      versions: ["BOBS27_V1", "BOBS27_V2", "BOBS27_V3"],
      plain: ["BOBS27_V1", "BOBS27_V3"],
      isEngine: (engine): engine is Bobs27Engine =>
        engine instanceof Bobs27Engine,
      fold: foldBobs27State,
    }),
    ...dictatedBotPlay(bobs27TargetOf),
    ...bobs27PlayMethods,
  };
}
