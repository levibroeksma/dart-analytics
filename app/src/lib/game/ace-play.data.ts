import { seatLabelReadouts, seatStateFor } from "@lib/game/play-screen.data";
import { matchWinnerName } from "@lib/game/match-result-text";
import {
  numberBullMissBoardPlay,
  storeFoldedState,
} from "@lib/game/seat-race-play";
import {
  aceLastLabel,
  aceRoundResults,
  aceRoundRow,
  aceSeatResult,
  aceSeatTarget,
  aceTargetLabel,
  mintAceDrawSeed,
} from "@lib/game/ace-seats";
import {
  playUploadAndCompleteSession,
  replayedVersion,
  runPlayAgain,
} from "@lib/game/play-lifecycle";
import type { AceSnapshot, AceV2Snapshot } from "@lib/types";
import type { AceSeatState } from "@modules/types";
import type { AcePlayContext, AceResultsSnapshot, AceRoundRow } from "./types";
import {
  AceEngine,
  aceDartPoints,
  aceTargetFor,
  foldAceState,
} from "@modules/game/ace.engine.module";
import { inExtraRounds } from "@modules/game/visit-points-kernel.module";

/** The configs this page plays, one per version. */
type AceConfig = AceSnapshot | AceV2Snapshot;

const VERSIONS = {
  rulesetVersionKey: "ACE_V1",
  settingsVersionKey: "ACE_V2",
} as const;

/** `acePlay`'s readouts; each reads its instance through `this`. */
const acePlayReadouts = {
  state: storeFoldedState(foldAceState),

  /** Play-header subtitle: the active seat's round of the total, or the extra round. */
  subtitle(this: AcePlayContext): string {
    const config = this.$store.game.configSnapshot;
    const state = this.state();
    const seat = seatStateFor(state, state?.activeParticipantRef ?? "");
    if (!config || !state || !seat) return "";
    if (inExtraRounds(state, config.rounds))
      return `Extra round ${seat.visits + 1 - config.rounds}`;
    return `Round ${Math.min(seat.visits + 1, config.rounds)} of ${config.rounds}`;
  },

  /**
   * The target a seat throws at next (the number, or `Bull`), its total, its
   * open visit's points (`—` before a dart) and how its last closed round
   * scored: `+3`, `0`, or `—` before its first.
   */
  ...seatLabelReadouts<
    AcePlayContext,
    AceSeatState,
    "target" | "total" | "visit" | "last"
  >({
    target: (seat, context) => {
      const config = context.$store.game.configSnapshot!;
      const isExtra = inExtraRounds(context.state()!, config.rounds);
      return aceTargetLabel(aceSeatTarget(seat, config, isExtra));
    },
    total: (seat) => String(seat.total),
    visit: (seat) => (seat.dartsInVisit > 0 ? String(seat.openPoints) : "—"),
    last: (seat, { $store: { game } }) =>
      aceLastLabel(game, game.configSnapshot!, seat.participantRef),
  }),

  isBullVisit: () => false,
};

/** `acePlay`'s result and replay methods; each reads its instance through `this`. */
const acePlayResults = {
  uploadAndCompleteSession(this: AcePlayContext): Promise<void> {
    return playUploadAndCompleteSession(this, (finalState) => {
      const rounds = aceRoundResults(
        this.$store.game,
        this.$store.game.configSnapshot!,
      );
      return {
        status: "COMPLETE",
        winningSideKey: finalState.winningSideKey,
        seats: finalState.seats.map((seat, index) =>
          aceSeatResult(seat, rounds, index),
        ),
        rounds,
      };
    });
  },

  resultsTitle(this: AcePlayContext): string {
    const snapshot = this.resultsSnapshot;
    if (!snapshot) return "Session complete";
    const winner = matchWinnerName(
      this.$store.game.seats,
      snapshot.winningSideKey,
    );
    return winner ? `${winner} wins!` : "Shared win";
  },

  /** The results' round list: each round with its target and the seats' points. */
  roundRows(this: AcePlayContext): AceRoundRow[] {
    return (this.resultsSnapshot?.rounds ?? []).map(aceRoundRow);
  },

  /** Replays the same version and settings: a fresh draw, the chosen starter first. */
  playAgain(this: AcePlayContext) {
    const { key, buildOverrides } = replayedVersion<AceConfig>(
      this.$store.game.rulesetVersionKey,
      VERSIONS,
    );
    return runPlayAgain(
      this,
      "ACE",
      key,
      (engine) => (engine instanceof AceEngine ? engine : null),
      (prior) => {
        const drawSeed = mintAceDrawSeed();
        if (buildOverrides) return buildOverrides({ ...prior, drawSeed });
        return {
          snapshot: { ...prior, drawSeed },
          wire: { rounds: prior.rounds, drawSeed },
        };
      },
    );
  },
};

export function acePlay() {
  return {
    ...numberBullMissBoardPlay<AceEngine, AceResultsSnapshot, AceConfig>({
      gameTypeKey: "ACE",
      ...VERSIONS,
      isEngine: (engine): engine is AceEngine => engine instanceof AceEngine,
      previewHit: (dart, config, round) =>
        aceDartPoints(aceTargetFor(config!.drawSeed, round), dart) > 0,
    }),
    ...acePlayReadouts,
    ...acePlayResults,
  };
}
