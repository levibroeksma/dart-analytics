import { abandonTraining } from "@client/api/training-sessions";
import { toSnapshot } from "@lib/game/rulesets/config-codec";
import { gameStep } from "../game-step.data";
import type { StartTrainingStepResponseData } from "@client/api/types";
import type { GameStepAdapter } from "./interfaces";
import type { GameStepResult } from "./types";
import type {
  RoutinePlayContext,
  GameStepPlayContext,
  RulesetVersionKey,
} from "@lib/types";

/**
 * Reads a finished game step's own results snapshot. `ctx.game` is typed
 * as the narrow `GameStepPlayContext` `gameStep()` returns, which carries
 * no `resultsSnapshot` — every concrete game store actually has one, so
 * the caller names its own seat's shape.
 */
function finishedSeat<TSeat>(ctx: RoutinePlayContext): TSeat | undefined {
  return (ctx.game as { resultsSnapshot?: { seats: TSeat[] } } | null)
    ?.resultsSnapshot?.seats[0];
}

/** Seats the server's start-step response, its one player included, into `$store.game`. */
function seatSoloGame(
  ctx: RoutinePlayContext,
  result: StartTrainingStepResponseData,
  rulesetVersionKey: RulesetVersionKey,
): void {
  ctx.$store.game.startSession({
    gameTypeKey: result.gameTypeKey,
    rulesetVersionKey: result.rulesetVersionKey,
    sessionId: result.sessionId,
    templateRef: null,
    configSnapshot: {
      ...toSnapshot(rulesetVersionKey, result.configuration),
      seats: [
        {
          participantRef: result.participant.ref,
          displayName: result.participant.displayName,
          sideKey: "A",
          participantTypeKey: "PLAYER",
        },
      ],
    },
    captureModeKey: result.captureModeKey,
    inputModeKey: result.inputModeKey,
  });
}

/**
 * Builds the `StepAdapter` for one routine-eligible game ruleset. `open` seats
 * the server's start-step response into `$store.game`, starts the routine's
 * own session clock, and wraps `playFactory` in `gameStep` so the game's own
 * completion advances the routine. `summarise` turns the finished seat into
 * the step's summary rows; a run without one has no summary.
 */
export function gameAdapter<TSeat>(input: {
  rulesetVersionKey: RulesetVersionKey;
  headerLabel: string;
  title: string;
  playFactory: () => GameStepPlayContext;
  summarise: (seat: TSeat) => GameStepResult;
}): GameStepAdapter {
  const key = `GAME:${input.rulesetVersionKey}` as const;
  return {
    key,
    headerLabel: input.headerLabel,
    title: input.title,
    panel: key,
    playFactory: input.playFactory,
    open(ctx, result) {
      seatSoloGame(ctx, result, input.rulesetVersionKey);
      ctx.$store.trainingSession.setGameSession(result.sessionId);
      ctx.startSessionClock();
      ctx.game = gameStep(
        input.playFactory,
        () => ctx.completeCurrentStep(),
        async () => {
          if (ctx.activityId) await abandonTraining(ctx.activityId);
        },
      );
    },
    facts() {
      return null;
    },
    completesOwnSession: true,
    summarise(ctx) {
      const seat = finishedSeat<TSeat>(ctx);
      return seat ? { stepKey: key, ...input.summarise(seat) } : null;
    },
    close(ctx) {
      ctx.$store.trainingSession.setGameSession(null);
      ctx.game = null;
    },
  };
}
