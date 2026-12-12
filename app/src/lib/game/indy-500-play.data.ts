import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
  seatLabelReadouts,
} from "@lib/game/play-screen.data";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import { matchWinnerName } from "@lib/game/match-result-text";
import {
  indy500LastVisitLabel,
  indy500SeatResult,
} from "@lib/game/indy-500-seats";
import { numberBullMissTapActions } from "@lib/game/marks-play.data";
import {
  playPreviewSegments,
  playUploadAndCompleteSession,
  runPlayAgain,
  resumeGameEngine,
} from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import { isEitherBull } from "@modules/game/board-progression.module";
import type { RulesetVersionKey } from "@lib/types";
import type { Indy500SeatState, Indy500State } from "@modules/types";
import type {
  GamePreviewSegment,
  Indy500PlayContext,
  Indy500ResultsSnapshot,
  MarksRing,
} from "./types";
import {
  INDY_500_TARGET,
  Indy500Engine,
  foldIndy500State,
} from "@modules/game/indy-500.engine.module";

const GAME_TYPE_KEY = "INDY_500";
const RULESET_VERSION_KEY: RulesetVersionKey = "INDY_500_V1";

type IndyLabel = "total" | "visit" | "pit" | "last";

/** `indy500Play`'s seat readouts; each reads its instance through `this`. */
const indy500PlayReadouts = {
  state(this: Indy500PlayContext): Indy500State | null {
    const { configSnapshot, stages, turns } = this.$store.game;
    return configSnapshot
      ? foldIndy500State({ stages, turns }, configSnapshot)
      : null;
  },

  /** Play-header subtitle: the exact target and the pit-stop interval. */
  subtitle(this: Indy500PlayContext): string {
    return this.$store.game.configSnapshot
      ? joinSubtitle([`Exactly ${INDY_500_TARGET}`, "Pit stop every 100"])
      : "";
  },

  /**
   * Total toward 500; the open visit's game points (`—` before a dart);
   * `Bull` while a pit stop is owed, else `Clear`; the last visit's result.
   */
  ...seatLabelReadouts<Indy500PlayContext, Indy500SeatState, IndyLabel>({
    total: (seat) => String(seat.total),
    visit: (seat) => (seat.dartsInVisit > 0 ? String(seat.openPoints) : "—"),
    pit: (seat) => (seat.owed ? "Bull" : "Clear"),
    last: (seat, context) => {
      const { configSnapshot, turns } = context.$store.game;
      return configSnapshot
        ? indy500LastVisitLabel(turns, configSnapshot, seat.participantRef)
        : "";
    },
  }),

  /** The open (or last) visit's darts: a bull or a scoring dart is a hit. */
  previewSegments(this: Indy500PlayContext): GamePreviewSegment[] {
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) => (dart.score > 0 || isEitherBull(dart) ? "hit" : "miss"),
    );
  },
};

/** `indy500Play`'s result and replay methods; each reads its instance through `this`. */
const indy500PlayResults = {
  /** `<name> wins!`; a finished race always has one winner. */
  resultsTitle(this: Indy500PlayContext): string {
    const side = this.resultsSnapshot?.winningSideKey ?? null;
    const winner = matchWinnerName(this.$store.game.seats, side);
    return winner ? `${winner} wins!` : "Session complete";
  },

  /** Stores each seat's result row once the race is won. */
  uploadAndCompleteSession(this: Indy500PlayContext): Promise<void> {
    return playUploadAndCompleteSession(this, ({ winningSideKey, seats }) => ({
      status: "COMPLETE",
      winningSideKey,
      seats: seats.map(indy500SeatResult),
    }));
  },

  /** Replays the same preset with the chosen starter seated first. */
  playAgain(this: Indy500PlayContext) {
    return runPlayAgain(this, GAME_TYPE_KEY, RULESET_VERSION_KEY, (engine) =>
      engine instanceof Indy500Engine ? engine : null,
    );
  },
};

export function indy500Play() {
  return {
    ...playScreenState<Indy500Engine, Indy500ResultsSnapshot>(),
    ...playAgainStarterData(),
    ...boardPlayActions({
      gameTypeKey: GAME_TYPE_KEY,
      resume: (game) =>
        resumeGameEngine(
          game,
          RULESET_VERSION_KEY,
          (engine): engine is Indy500Engine => engine instanceof Indy500Engine,
        ),
    }),
    ...playScreenActions(),

    ring: "SINGLE" as MarksRing,
    ...indy500PlayReadouts,
    ...numberBullMissTapActions(),
    ...indy500PlayResults,
  };
}
