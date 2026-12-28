import {
  botFlightSchedule,
  dartLabel,
  observationPercent,
} from "@lib/game/bot-flight";
import { BOT_PACING, botQuickScoreDartIndex } from "@lib/game/play-bot-seat";
import { playCommitDart } from "@lib/game/play-visit";
import type {
  BotDartThrower,
  BotFlight,
  BotFlightPhase,
  BotPacing,
  BotQuickScoreFold,
  BotQuickScoreThrower,
  DartbotSeat,
  PlayLifecycleContext,
  Seated,
} from "@lib/types";
import type { GameEngine, GameEngineFactory } from "@modules/interfaces";
import type {
  DartObservation,
  EngineFacts,
  MultiSeatState,
} from "@modules/types";

const CENTRE_PERCENT = { leftPercent: 50, topPercent: 50 };

function botStillActive<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  botParticipantRef: string,
): boolean {
  return (
    !context.finished &&
    !context.$store.game.timerPaused &&
    context.engine?.state().activeParticipantRef === botParticipantRef
  );
}

/**
 * One bot dart through its flight: `aim`, `fly`, `hit` share `preThrowMs`
 * (`botFlightSchedule`), then `land` holds for `postThrowMs` after `commit`
 * runs. Returns `false` without landing as soon as `stillBots` fails after a
 * beat; `landed` gains the dart once it lands.
 */
async function flyBotDart(
  context: { botFlight?: BotFlight | null },
  observation: DartObservation,
  pacing: BotPacing,
  landed: BotFlight["landed"],
  wait: (ms: number) => Promise<void>,
  stillBots: () => boolean,
  commit: () => Promise<void> = async () => {},
): Promise<boolean> {
  const point = observationPercent(observation) ?? CENTRE_PERCENT;
  const schedule = botFlightSchedule(pacing.preThrowMs);
  const beats: [BotFlightPhase, number][] = [
    ["aim", schedule.aimMs],
    ["fly", schedule.flyMs],
    ["hit", schedule.hitMs],
  ];
  for (const [phase, ms] of beats) {
    context.botFlight = {
      dartIndex: landed.length,
      phase,
      ...point,
      landed: [...landed],
    };
    await wait(ms);
    if (!stillBots()) return false;
  }
  await commit();
  landed.push({ ...point, label: dartLabel(observation) });
  context.botFlight = {
    dartIndex: landed.length - 1,
    phase: "land",
    ...point,
    landed: [...landed],
  };
  await wait(pacing.postThrowMs);
  return true;
}

function defaultBotWait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Drives the bot's whole visit under `VISUAL_BOARD`: one real `playCommitDart`
 * call per dart, for as long as the engine's own active seat stays the bot's.
 * The loop condition is what makes "the bot can hold consecutive turns"
 * (score-compare, one seat finished) and "the bot may have opened the leg"
 * both fall out for free — neither is special-cased here.
 *
 * Two re-entrancy guards, both required (`08-DartBot.md` §Re-entrancy):
 * `context.botThrowing` makes a second concurrent call for the same trigger
 * a no-op, and the active-seat re-check right after `wait(pacing.preThrowMs)`
 * — before recording — abandons the throw if a user action (most likely
 * `undoToActiveSeat`) moved the active seat away from the bot during the
 * delay. Guard 2 is load-bearing on its own; guard 1 only prevents two
 * *overlapping* loops from both reaching guard 2's window at once.
 *
 * Each dart's `preThrowMs` is split into the flight's aim, fly and hit beats
 * (`botFlightSchedule`), with `context.botFlight` set for each so the board
 * can draw it; the dart lands into `land` for `postThrowMs`. The seat is
 * re-checked after every beat, and `botFlight` is cleared however the loop
 * ends.
 *
 * `wouldComplete` is forwarded to each `playCommitDart`; see there.
 */
export async function playRunBotVisualBoardVisit<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    botThrowing: boolean;
    botFlight?: BotFlight | null;
  },
  botParticipantRef: string,
  throwDart: BotDartThrower,
  wait: (ms: number) => Promise<void> = defaultBotWait,
  wouldComplete?: (observation: DartObservation) => boolean,
): Promise<void> {
  if (context.botThrowing || !context.engine) return;
  if (context.$store.game.timerPaused) return;
  if (context.engine.state().activeParticipantRef !== botParticipantRef) return;

  const stillBots = () => botStillActive(context, botParticipantRef);

  context.botThrowing = true;
  const landed: BotFlight["landed"] = [];
  try {
    while (stillBots()) {
      const { observation, pacing } = throwDart();
      const flew = await flyBotDart(
        context,
        observation,
        pacing,
        landed,
        wait,
        stillBots,
        () => playCommitDart(context, observation, wouldComplete),
      );
      if (!flew) return;
    }
  } finally {
    context.botThrowing = false;
    context.botFlight = null;
  }
}

/**
 * Replays a QUICK_SCORE bot visit's darts on the board (`botFlight`) with the
 * visual board's own beats, recording nothing. Resolves `true` once every
 * dart has landed, `false` (flight cleared) as soon as the session finishes,
 * pauses or the active seat leaves the bot, so the caller skips recording.
 */
export async function playAnimateBotDarts<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    botFlight?: BotFlight | null;
  },
  botParticipantRef: string,
  darts: readonly DartObservation[],
  wait: (ms: number) => Promise<void> = defaultBotWait,
  pacing: BotPacing = BOT_PACING,
): Promise<boolean> {
  const stillBots = () => botStillActive(context, botParticipantRef);
  const landed: BotFlight["landed"] = [];
  try {
    for (const observation of darts) {
      if (!stillBots()) return false;
      const flew = await flyBotDart(
        context,
        observation,
        pacing,
        landed,
        wait,
        stillBots,
      );
      if (!flew) return false;
    }
    return true;
  } finally {
    context.botFlight = null;
  }
}

/**
 * Feeds `throwDart`'s darts into a throwaway instance of the same ruleset,
 * built from `facts` exactly as a page's own `resumeEngine` rehydrates one —
 * `08-DartBot.md` §The Play Loop's "a scratch engine, never arithmetic in
 * the adapter". The scratch engine is discarded when this returns; its
 * final visit's `totalScore`/`darts.length` and the thrown darts survive. The
 * darts are for `playAnimateBotDarts` to replay on the board and never reach
 * the fact log (08-DartBot.md §The Play Loop).
 *
 * `throwDart` reads the scratch engine's own state — the only way a
 * QUICK_SCORE strategy can re-target between darts without the adapter or
 * DartBot computing a score itself — and always returns a `DartObservation`
 * — the bot throws three real darts internally under every capture mode
 * (§Strategy Layer and Game Coverage) — so the cast below asserts only that
 * every ruleset's own input union already includes `DartObservation` as one
 * of its variants, which `isDartObservationInput` (`turn-log.module.ts`,
 * D241) exists to prove true for every registered engine.
 */
export function playFoldBotQuickScoreVisit<TConfig, TInput, TState>(
  factory: GameEngineFactory<TConfig, TInput, TState>,
  config: TConfig,
  facts: EngineFacts,
  throwDart: BotQuickScoreThrower<TState>,
  dartsPerVisit: number,
): BotQuickScoreFold {
  const scratch = factory.create(config, facts);
  const darts: DartObservation[] = [];
  for (let i = 0; i < dartsPerVisit && !scratch.isComplete(); i++) {
    const dart = throwDart(scratch.state());
    darts.push(dart);
    scratch.record(dart as TInput);
    if (scratch.facts().turns.at(-1)?.completedAt) break;
  }
  const visitTurn = scratch.facts().turns.at(-1)!;
  return {
    totalScore: visitTurn.totalScore,
    dartsThrown: visitTurn.darts.length,
    darts,
  };
}

/**
 * A seated DartBot's whole QUICK_SCORE visit: folds it on a scratch engine
 * from the bot's next QUICK_SCORE dart index (`throwDart` gets each dart's
 * index), then flies the darts on the board. Resolves the visit's total for
 * the page to record, or null when the flight was cut short.
 */
export async function playBotQuickScoreVisit<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
  TInput,
  TState,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    botFlight?: BotFlight | null;
  },
  botSeat: DartbotSeat,
  factory: GameEngineFactory<NoInfer<Seated<TConfig>>, TInput, TState>,
  throwDart: (state: TState, dartIndex: number) => DartObservation,
  dartsPerVisit: number,
): Promise<number | null> {
  if (!context.engine || !context.$store.game.configSnapshot) return null;
  let dartIndex = botQuickScoreDartIndex(
    context.$store.game.turns,
    botSeat.participantRef,
    dartsPerVisit,
  );
  const fold = playFoldBotQuickScoreVisit(
    factory,
    context.$store.game.configSnapshot,
    context.engine.facts(),
    (state) => throwDart(state, dartIndex++),
    dartsPerVisit,
  );
  if (!(await playAnimateBotDarts(context, botSeat.participantRef, fold.darts)))
    return null;
  return fold.totalScore;
}
