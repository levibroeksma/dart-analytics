import { playAgainStarterData } from "@lib/game/play-again-starter";
import {
  resumeVersionedEngine,
  runPlayAgain,
  variantsPlayAgain,
} from "@lib/game/play-lifecycle";
import {
  boardPlayActions,
  playScreenActions,
  playScreenState,
  resetTimerForPlayAgain,
  timedPlayData,
} from "@lib/game/play-screen.data";
import {
  resumeTimedRun,
  startTimedRun,
  timedRunActions,
} from "@lib/game/timed-run-play";
import type { RulesetVersionKey, Seated } from "@lib/types";
import type { GameEngine } from "@modules/interfaces";
import type {
  DartObservation,
  EngineFacts,
  MultiSeatState,
} from "@modules/types";
import type {
  ExpirableEngine,
  PlayAgainOverrides,
  PlayLifecycleContext,
  PlayStoreContext,
  TimedRunContext,
} from "./types";

type TimedBoardEngine = GameEngine<DartObservation, MultiSeatState> &
  ExpirableEngine;

type TimedBoardContext<
  TConfig,
  TEngine extends TimedBoardEngine,
  TResults,
> = PlayLifecycleContext<TConfig, TEngine, TResults> &
  Pick<TimedRunContext, "timer" | "$watch" | "finishIfExpired">;

type ReplayOverrides<TConfig> = (
  prior: Seated<TConfig>,
) => PlayAgainOverrides<TConfig>;

/**
 * The play-page base of a board game that can run against the clock (Around
 * the Clock, Shanghai): screen state, the starter step, board darts, the
 * countdown, resume for `versions`, the folded `state()` and Play Again.
 * Play Again replays the session's own version, resends `overrides` and
 * restarts the clock; a version in `plain` has no settings and resends none.
 * `overrides` defaults to every setting of the prior config.
 */
export function timedBoardPlay<
  TConfig extends object,
  TEngine extends TimedBoardEngine,
  TState,
  TResults,
>(spec: {
  gameTypeKey: string;
  versions: readonly RulesetVersionKey[];
  plain?: readonly RulesetVersionKey[];
  isEngine: (candidate: unknown) => candidate is TEngine;
  fold: (
    facts: EngineFacts,
    config: Seated<TConfig>,
    timerExpired: boolean,
  ) => TState;
  overrides?: ReplayOverrides<TConfig>;
}) {
  const versions = new Set(spec.versions);
  return {
    ...playScreenState<TEngine, TResults>(),
    ...playAgainStarterData(),
    ...boardPlayActions({
      gameTypeKey: spec.gameTypeKey,
      resume: (game: PlayStoreContext<TConfig>["game"]) =>
        resumeVersionedEngine(game, versions, spec.isEngine),
      afterInit: (context) =>
        resumeTimedRun(context as unknown as TimedRunContext),
    }),
    ...playScreenActions(),
    ...timedPlayData(),
    ...timedRunActions(),

    /** The store's facts folded by the game's rules; null before the config loads. */
    state(this: PlayStoreContextHolder<TConfig>): TState | null {
      const { configSnapshot, stages, turns, timerExpired } = this.$store.game;
      return configSnapshot
        ? spec.fold({ stages, turns }, configSnapshot, timerExpired ?? false)
        : null;
    },

    /** Replays the session's own version and settings, a timed session with a fresh clock. */
    playAgain(this: TimedBoardContext<TConfig, TEngine, TResults>) {
      const key = this.$store.game.rulesetVersionKey;
      if (!key || !versions.has(key)) return Promise.resolve();
      return runPlayAgain(
        this,
        spec.gameTypeKey,
        key,
        (engine) => (spec.isEngine(engine) ? engine : null),
        spec.plain?.includes(key)
          ? undefined
          : (spec.overrides ?? variantsPlayAgain<TConfig>(key)),
        () => resetTimerForPlayAgain(this),
        (engine) => startTimedRun(this, engine),
      );
    },
  };
}

type PlayStoreContextHolder<TConfig> = { $store: PlayStoreContext<TConfig> };
