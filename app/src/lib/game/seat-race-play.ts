import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
} from "@lib/game/play-screen.data";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import { matchWinnerName } from "@lib/game/match-result-text";
import { numberBullMissTapActions } from "@lib/game/marks-play.data";
import {
  playUploadAndCompleteSession,
  replayedVersion,
  resumePlayVersion,
  runPlayAgain,
} from "@lib/game/play-lifecycle";
import { playCommitDart, playPreviewSegments } from "@lib/game/play-visit";
import type { RulesetVersionKey, Seated } from "@lib/types";
import type { GameEngine } from "@modules/interfaces";
import type {
  DartFact,
  DartObservation,
  EngineFacts,
  MultiSeatState,
  SeatState,
} from "@modules/types";
import { activeSeatState } from "@modules/game/seat-state.module";
import type {
  GamePreviewSegment,
  MarksRing,
  MulliganLadderCell,
  PlayLifecycleContext,
  PlayStoreContext,
  SeatRaceResults,
} from "./types";

/** Whether a preview dart is a hit, from the config and the thrower's zero-based visit index (its hole or round). */
type PreviewHit<TConfig> = (
  dart: DartFact,
  config: Seated<TConfig> | null,
  visitIndex: number,
) => boolean;

/** A finished seated game's state: one winning side (or none) and its seats. */
type SeatRaceState<TSeat extends SeatState> = MultiSeatState<TSeat> & {
  winningSideKey: string | null;
};

/** What `openTargetReadouts` reads: a folded state with its open targets. */
type OpenTargetContext = {
  state(): { open: readonly number[] } | null;
};

/** What `storedStandings` reads: the stored result rows and the seat names. */
type StandingsContext<TRow> = {
  resultsSnapshot: { seats: TRow[] } | null;
  $store: { game: { seats: readonly { displayName: string }[] } };
};

/** What `stopKeyActions` reads: the play lifecycle and its folded state. */
type StopKeyContext<TState> = PlayLifecycleContext<
  unknown,
  GameEngine<DartObservation, unknown>,
  unknown
> & {
  state(): TState | null;
  canStop(): boolean;
};

type SeatRaceContext<TSeat extends SeatState, TRow> = PlayLifecycleContext<
  unknown,
  GameEngine<DartObservation, SeatRaceState<TSeat>>,
  SeatRaceResults<TRow>
>;

/** The visit preview of a page whose darts are a hit or a miss by `previewHit`. */
function hitPreview<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(previewHit: PreviewHit<TConfig>, previewDarts?: number) {
  return {
    /** The open (or last) visit's darts, each a hit or a miss by `previewHit`. */
    previewSegments(
      this: PlayLifecycleContext<TConfig, TEngine, TResults>,
    ): GamePreviewSegment[] {
      const { configSnapshot, turns } = this.$store.game;
      const thrower = turns.at(-1)?.participantRef;
      const visitIndex =
        turns.filter((turn) => turn.participantRef === thrower).length - 1;
      return playPreviewSegments(
        turns,
        this.hiddenTurnKey,
        (dart) =>
          previewHit(dart, configSnapshot, visitIndex) ? "hit" : "miss",
        previewDarts,
      );
    },
  };
}

/**
 * The play-page base of a seated board game on the number/bull/miss tap
 * input (Indy 500, Castle): screen state, the starter step, board darts and
 * resume for `rulesetVersionKey` and `settingsVersionKey` (the version whose
 * settings Play Again resends in full), the shared actions, the tap handlers
 * and Play Again, which on the first version resends `wire(prior config)` as overrides when given
 * (a setup choice such as Gold Hunt's rounds) and otherwise the plain preset.
 * With `previewHit`, the visit preview marks each dart a hit or a miss by it,
 * given the thrower's visit index (Golf Darts' hole); `previewDarts` narrows
 * the strip for a shorter visit (Lawn Darts' 2).
 */
export function numberBullMissBoardPlay<
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
  TConfig extends object = object,
>(spec: {
  gameTypeKey: string;
  rulesetVersionKey: RulesetVersionKey;
  settingsVersionKey?: RulesetVersionKey;
  isEngine: (candidate: unknown) => candidate is TEngine;
  wire?: (prior: Seated<TConfig>) => Record<string, unknown>;
  previewHit?: PreviewHit<TConfig>;
  previewDarts?: number;
}) {
  const { previewHit, previewDarts } = spec;
  return {
    ...playScreenState<TEngine, TResults>(),
    ...playAgainStarterData(),
    ...boardPlayActions({
      gameTypeKey: spec.gameTypeKey,
      resume: (game: PlayStoreContext<TConfig>["game"]) =>
        resumePlayVersion(game, spec, spec.isEngine),
    }),
    ...playScreenActions(),
    ring: "SINGLE" as MarksRing,
    ...numberBullMissTapActions(),

    /** Replays the same preset with the chosen starter seated first. */
    playAgain(this: PlayLifecycleContext<TConfig, TEngine, TResults>) {
      const { key, buildOverrides } = replayedVersion<TConfig>(
        this.$store.game.rulesetVersionKey,
        spec,
      );
      return runPlayAgain(
        this,
        spec.gameTypeKey,
        key,
        (engine) => (spec.isEngine(engine) ? engine : null),
        buildOverrides,
      );
    },

    ...(previewHit &&
      hitPreview<TConfig, TEngine, TResults>(previewHit, previewDarts)),
  };
}

/**
 * The results methods of a seated game with one winner: the stored snapshot
 * is each folded seat's `seatResult` row, and the title `<name> wins!`, or
 * `noWinner` when the finished game has none (a draw).
 */
export function seatRaceResults<TSeat extends SeatState, TRow>(
  seatResult: (seat: TSeat) => TRow,
  noWinner = "Session complete",
) {
  return {
    /** `<name> wins!`, `noWinner` without one; `Session complete` before the results exist. */
    resultsTitle(this: SeatRaceContext<TSeat, TRow>): string {
      const snapshot = this.resultsSnapshot;
      if (!snapshot) return "Session complete";
      const winner = matchWinnerName(
        this.$store.game.seats,
        snapshot.winningSideKey,
      );
      return winner ? `${winner} wins!` : noWinner;
    },

    /** Stores each seat's result row once the game is won. */
    uploadAndCompleteSession(
      this: SeatRaceContext<TSeat, TRow>,
    ): Promise<void> {
      return playUploadAndCompleteSession(
        this,
        ({ winningSideKey, seats }) => ({
          status: "COMPLETE",
          winningSideKey,
          seats: seats.map(seatResult),
        }),
      );
    },
  };
}

/**
 * The `OpenNumbersBar` readouts over a folded state's shared `open` list
 * (Shoot Out, Scram): the open count, blank before the state folds, and
 * whether a target is open, every target reading open until then.
 */
export const openTargetReadouts = {
  openCountLabel(this: OpenTargetContext): string {
    const state = this.state();
    return state ? String(state.open.length) : "";
  },

  isOpen(this: OpenTargetContext, target: number): boolean {
    return this.state()?.open.includes(target) ?? true;
  },
};

/**
 * A results sheet's `standings()`: the stored result rows ranked by `rank`
 * with the seats' display names in stored order; empty before results.
 */
export function storedStandings<TRow, TStanding>(
  rank: (rows: readonly TRow[], names: readonly string[]) => TStanding[],
) {
  return function standings(this: StandingsContext<TRow>): TStanding[] {
    return rank(
      this.resultsSnapshot?.seats ?? [],
      this.$store.game.seats.map((seat) => seat.displayName),
    );
  };
}

/**
 * A play page's `state()`: `fold` over the store's stages and turns with its
 * config snapshot; null before the config loads.
 */
export function storeFoldedState<TConfig, TState>(
  fold: (facts: EngineFacts, config: TConfig) => TState,
) {
  return function state(this: {
    $store: { game: EngineFacts & { configSnapshot: TConfig | null } };
  }): TState | null {
    const { configSnapshot, stages, turns } = this.$store.game;
    return configSnapshot ? fold({ stages, turns }, configSnapshot) : null;
  };
}

/**
 * A play page's `previewSegments()` where a dart's hit depends on the thrower's
 * seat before the visit: folds every turn but the last, finds its thrower,
 * and lets `judge` mark each of its darts (Bingo Darts, Neighbours).
 */
export function seatJudgedPreview<
  TConfig,
  TSeat extends { participantRef: string },
>(
  fold: (facts: EngineFacts, config: TConfig) => { seats: readonly TSeat[] },
  judge: (
    seat: TSeat,
    darts: readonly DartFact[],
    config: TConfig,
  ) => readonly boolean[],
) {
  return function previewSegments(this: {
    hiddenTurnKey: string | null;
    $store: { game: EngineFacts & { configSnapshot: TConfig | null } };
  }): GamePreviewSegment[] {
    const { turns, stages, configSnapshot } = this.$store.game;
    const last = turns.at(-1);
    const before =
      last && configSnapshot
        ? fold(
            { stages, turns: turns.slice(0, -1) },
            configSnapshot,
          ).seats.find((seat) => seat.participantRef === last.participantRef)
        : undefined;
    const marked =
      before && last && configSnapshot
        ? judge(before, last.darts, configSnapshot)
        : [];
    return playPreviewSegments(turns, this.hiddenTurnKey, (_dart, index) =>
      marked[index] ? "hit" : "miss",
    );
  };
}

/**
 * A whole seated number/bull/miss play page with one winner (Hare and Hounds,
 * English Cricket): `numberBullMissBoardPlay` for `spec`, the game's
 * `readouts`, then `seatRaceResults` with `seatResult` and `noWinner`.
 */
export function seatRaceBoardPlay<
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TSeat extends SeatState,
  TRow,
  TReadouts extends object,
  TConfig extends object = object,
>(
  spec: {
    gameTypeKey: string;
    rulesetVersionKey: RulesetVersionKey;
    settingsVersionKey?: RulesetVersionKey;
    isEngine: (candidate: unknown) => candidate is TEngine;
    seatResult: (seat: TSeat) => TRow;
    noWinner?: string;
    wire?: (prior: Seated<TConfig>) => Record<string, unknown>;
    previewHit?: PreviewHit<TConfig>;
    previewDarts?: number;
  },
  readouts: TReadouts,
) {
  return {
    ...numberBullMissBoardPlay<TEngine, SeatRaceResults<TRow>, TConfig>(spec),
    ...readouts,
    ...seatRaceResults(spec.seatResult, spec.noWinner),
  };
}

/**
 * The `StopKey` methods of a game whose visit can end before its third dart
 * (Golf Darts' Stop, Blackjack Darts' Stick): `canStop()` once the folded
 * state says the open visit holds a dart, and `stop()` records `action`
 * through the engine as a dart.
 */
export function stopKeyActions<TState>(
  action: { kind: string },
  hasDart: (state: TState) => boolean,
) {
  return {
    canStop(this: StopKeyContext<TState>): boolean {
      const state = this.state();
      return !this.finished && state !== null && hasDart(state);
    },

    async stop(this: StopKeyContext<TState>): Promise<void> {
      if (!this.canStop()) return;
      await playCommitDart(this, action as unknown as DartObservation);
    },
  };
}

/** A page context a thrower's marks bar reads: the folded state and the seated names. */
type MarksBarContext<TSeat extends SeatState> = {
  state(): MultiSeatState<TSeat> | null;
  $store: {
    game: {
      seats: readonly { participantRef: string; displayName: string }[];
    };
  };
};

/**
 * `MarksLadderBar`'s readouts over the thrower's slots (Bingo Darts'
 * card, Shove Ha'penny's beds), under the bar's default names: `targetLabel`
 * (`closed/size`), `targetCaption` (`<name>'s <what> · <left> to close`) and
 * `ladder`, each cell closed at three
 * marks, current once marked, else ahead; blank and loading cells before
 * the state folds (`loading` cells).
 */
export function throwerMarksBar<
  TSeat extends SeatState & { marks: readonly number[] },
>(bar: {
  loading: number;
  what: string;
  closed: (seat: TSeat) => number;
  cellLabel: (seat: TSeat, index: number) => string;
}) {
  const thrower = (context: MarksBarContext<TSeat>): TSeat | null => {
    const state = context.state();
    return state ? activeSeatState(state) : null;
  };
  return {
    targetLabel(this: MarksBarContext<TSeat>): string {
      const seat = thrower(this);
      return seat ? `${bar.closed(seat)}/${seat.marks.length}` : "";
    },
    targetCaption(this: MarksBarContext<TSeat>): string {
      const seat = thrower(this);
      if (!seat) return "";
      const name =
        this.$store.game.seats.find(
          (each) => each.participantRef === seat.participantRef,
        )?.displayName ?? "";
      return `${name}'s ${bar.what} · ${seat.marks.length - bar.closed(seat)} to close`;
    },
    ladder(this: MarksBarContext<TSeat>): MulliganLadderCell[] {
      const seat = thrower(this);
      return Array.from(
        { length: seat?.marks.length ?? bar.loading },
        (_, index): MulliganLadderCell => {
          if (!seat) return { label: "", state: "loading", marks: 0 };
          const marks = seat.marks[index];
          const state = marks >= 3 ? "closed" : marks > 0 ? "current" : "ahead";
          return { label: bar.cellLabel(seat, index), state, marks };
        },
      );
    },
  };
}
