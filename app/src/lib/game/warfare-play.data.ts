import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import { warfareSeatResult } from "@lib/game/warfare-seats";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import type { Seated, WarfareSnapshot } from "@lib/types";
import type { WarfareSeatState } from "@modules/types";
import type { GamePreviewSegment, WarfarePlayContext } from "./types";
import {
  ARMIES,
  WarfareEngine,
  foldWarfareState,
  warfareHit,
  warfareRulesOf,
} from "@modules/game/warfare.engine.module";

type WarfareLabel = "soldiers" | "army" | "enemy" | "lost";

/** The seat other than `seat`. */
function enemyOf(context: WarfarePlayContext, seat: WarfareSeatState) {
  return context
    .state()
    ?.seats.find((other) => other.participantRef !== seat.participantRef);
}

/** The lives left in a seat's army. */
const livesLeft = (seat: WarfareSeatState): number =>
  seat.alive.reduce((sum, soldier) => sum + seat.lives[soldier], 0);

/** `warfarePlay`'s seat readouts; each reads its instance through `this`. */
const warfarePlayReadouts = {
  state: storeFoldedState(foldWarfareState),

  /** Play-header subtitle: `TOP 10 · BOTTOM 9`, soldiers left per army, or `TOP 28 lives · BOTTOM 30 lives` when a soldier has several; blank before config loads. */
  subtitle(this: WarfarePlayContext): string {
    const state = this.state();
    const config = this.$store.game.configSnapshot;
    if (!state || !config) return "";
    const several = warfareRulesOf(config).lives > 1;
    return joinSubtitle(
      state.seats.map((seat) =>
        several
          ? `${seat.army} ${livesLeft(seat)} lives`
          : `${seat.army} ${seat.alive.length}`,
      ),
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

  /** The open (or last) visit's darts: a dart that counts in the enemy army's numbers is a hit. */
  previewSegments(this: WarfarePlayContext): GamePreviewSegment[] {
    const { turns, configSnapshot } = this.$store.game;
    const thrower = turns.at(-1)?.participantRef;
    const army = this.state()?.seats.find(
      (seat) => seat.participantRef === thrower,
    )?.army;
    const enemy = ARMIES[army === "TOP" ? "BOTTOM" : "TOP"];
    const rules = configSnapshot ? warfareRulesOf(configSnapshot) : null;
    return playPreviewSegments(turns, this.hiddenTurnKey, (dart) =>
      rules &&
      warfareHit(dart, rules) > 0 &&
      enemy.includes(dart.hitTargetNumber ?? 0)
        ? "hit"
        : "miss",
    );
  },
};

export function warfarePlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "WARFARE",
      rulesetVersionKey: "WARFARE_V1",
      settingsVersionKey: "WARFARE_V2",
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
