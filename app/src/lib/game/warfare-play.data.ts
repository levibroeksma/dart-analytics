import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import { warfareSeatResult } from "@lib/game/warfare-seats";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import type { RulesetVersionKey, Seated, WarfareSnapshot } from "@lib/types";
import type { WarfareSeatState } from "@modules/types";
import type { GamePreviewSegment, WarfarePlayContext } from "./types";
import {
  ARMIES,
  WarfareEngine,
  foldWarfareState,
} from "@modules/game/warfare.engine.module";

const GAME_TYPE_KEY = "WARFARE";
const RULESET_VERSION_KEY: RulesetVersionKey = "WARFARE_V1";

type WarfareLabel = "soldiers" | "army" | "enemy" | "lost";

/** The seat other than `seat`. */
function enemyOf(context: WarfarePlayContext, seat: WarfareSeatState) {
  return context
    .state()
    ?.seats.find((other) => other.participantRef !== seat.participantRef);
}

/** `warfarePlay`'s seat readouts; each reads its instance through `this`. */
const warfarePlayReadouts = {
  state: storeFoldedState(foldWarfareState),

  /** Play-header subtitle: `TOP 10 · BOTTOM 9`, soldiers left per army; blank before config loads. */
  subtitle(this: WarfarePlayContext): string {
    const state = this.state();
    if (!state) return "";
    return joinSubtitle(
      state.seats.map((seat) => `${seat.army} ${seat.alive.length}`),
    );
  },

  /** Soldiers left, the army, the enemy's soldiers left, and own soldiers lost to friendly fire. */
  ...seatLabelReadouts<WarfarePlayContext, WarfareSeatState, WarfareLabel>({
    soldiers: (seat) => String(seat.alive.length),
    army: (seat) => (seat.army === "TOP" ? "Top" : "Bottom"),
    enemy: (seat, context) =>
      String(enemyOf(context, seat)?.alive.length ?? ""),
    lost: (seat) => String(seat.friendlyFire),
  }),

  /** The open (or last) visit's darts: a dart in the enemy army's numbers is a hit. */
  previewSegments(this: WarfarePlayContext): GamePreviewSegment[] {
    const thrower = this.$store.game.turns.at(-1)?.participantRef;
    const army = this.state()?.seats.find(
      (seat) => seat.participantRef === thrower,
    )?.army;
    const enemy = ARMIES[army === "TOP" ? "BOTTOM" : "TOP"];
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) =>
        dart.hitTargetNumber !== null && enemy.includes(dart.hitTargetNumber)
          ? "hit"
          : "miss",
    );
  },
};

export function warfarePlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: GAME_TYPE_KEY,
      rulesetVersionKey: RULESET_VERSION_KEY,
      isEngine: (engine): engine is WarfareEngine =>
        engine instanceof WarfareEngine,
      seatResult: warfareSeatResult,
      wire: (prior: Seated<WarfareSnapshot>) => ({
        player_army: prior.playerArmy,
      }),
    },
    warfarePlayReadouts,
  );
}
