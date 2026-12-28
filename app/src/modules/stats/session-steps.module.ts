import {
  applyBaseballDart,
  initialBaseballState,
} from "@modules/game/baseball.engine.module";
import { applyAroundTheClockDart } from "@modules/game/around-the-clock-dart.module";
import {
  initialAroundTheClockState,
  rulesOf,
} from "@modules/game/around-the-clock-rules.module";
import {
  applyBobs27Dart,
  initialBobs27State,
} from "@modules/game/bobs27.engine.module";
import {
  applyDoublesTrainingDart,
  initialDoublesTrainingState,
} from "@modules/game/doubles-training.engine.module";
import { foldSeatSteps } from "@modules/game/seat-state.module";
import {
  applyShanghaiDart,
  initialShanghaiState,
} from "@modules/game/shanghai.engine.module";
import {
  applySinglesTrainingDart,
  initialSinglesTrainingState,
} from "@modules/game/singles-training.engine.module";
import type {
  AroundTheClockEngineConfig,
  GameTypeKey,
  SeatFact,
  ShanghaiV2Snapshot,
} from "@lib/types";
import type { DartObservation, SeatFoldStep } from "@modules/types";
import { snapshotOf } from "./x01-checkout-sessions.module";
import type {
  AceDartCount,
  DecodedSnapshot,
  DartFoldRow,
  SessionSteps,
} from "./types";

/**
 * Stands in for whoever owns `v_stats_dart_facts`'s darts (phase-4 decision
 * 3): the fold is single-seat over the owner's own darts, and the session's
 * stored `seats` are never read, so nothing here depends on this seat's own
 * identity.
 */
const SYNTHETIC_SEAT: SeatFact = {
  participantRef: "derived-aims-seat",
  displayName: "",
  sideKey: "A",
  participantTypeKey: "PLAYER",
};

/**
 * Rebuilds a decoded snapshot into the one-seat config every walker below
 * folds against (phase-4 decision 3): the session's own stored `seats` are
 * dropped in favour of `SYNTHETIC_SEAT`, so a seatless historical snapshot
 * folds exactly the same as one that named real seats.
 */
export function oneSeatConfig(snapshot: DecodedSnapshot): DecodedSnapshot {
  return { ...snapshot, seats: [SYNTHETIC_SEAT] };
}

function observationOf(row: DartFoldRow): DartObservation {
  return {
    hitTargetNumber: row.hitTargetNumber,
    hitZoneKey: row.hitZoneKey,
    locationX: row.locationX,
    locationY: row.locationY,
  };
}

/**
 * Walks one game's one-seat config and dart log through its own reducer,
 * yielding every intermediate seat-state step (`foldSeatSteps`). Keyed by
 * `GameTypeKey` so `sessionSteps` can dispatch on `DartFoldRow.gameTypeKey`
 * directly; a game with no entry here contributes nothing and is skipped.
 */
type Walker = (
  config: DecodedSnapshot,
  darts: readonly DartObservation[],
) => readonly SeatFoldStep<unknown>[];

const WALKERS: Partial<Record<GameTypeKey, Walker>> = {
  ACE(_config, darts) {
    return foldSeatSteps<AceDartCount>(darts, { darts: 0 }, (state) => ({
      darts: state.darts + 1,
    }));
  },
  BASEBALL(config, darts) {
    const baseballConfig = config as Parameters<typeof initialBaseballState>[0];
    const initial = initialBaseballState(baseballConfig).seats[0]!;
    return foldSeatSteps(darts, initial, applyBaseballDart);
  },
  SINGLES_TRAINING(config, darts) {
    const singlesConfig = config as Parameters<
      typeof applySinglesTrainingDart
    >[0];
    const initial = initialSinglesTrainingState(singlesConfig).seats[0]!;
    return foldSeatSteps(darts, initial, (state, observation) =>
      applySinglesTrainingDart(singlesConfig, state, observation),
    );
  },
  DOUBLES_TRAINING(config, darts) {
    const doublesConfig = config as unknown as Parameters<
      typeof applyDoublesTrainingDart
    >[0];
    const seatedConfig = config as unknown as Parameters<
      typeof initialDoublesTrainingState
    >[0];
    const initial = initialDoublesTrainingState(seatedConfig).seats[0]!;
    return foldSeatSteps(darts, initial, (state, observation) =>
      applyDoublesTrainingDart(doublesConfig, state, observation),
    );
  },
  SHANGHAI(config, darts) {
    const shanghaiConfig = config as Parameters<typeof initialShanghaiState>[0];
    const difficulty =
      "difficulty" in config
        ? (config.difficulty as ShanghaiV2Snapshot["difficulty"])
        : "NORMAL";
    const initial = initialShanghaiState(shanghaiConfig).seats[0]!;
    return foldSeatSteps(darts, initial, (state, observation) =>
      applyShanghaiDart(state, observation, difficulty),
    );
  },
  AROUND_THE_CLOCK(config, darts) {
    const clockConfig = config as AroundTheClockEngineConfig;
    const rules = rulesOf(clockConfig);
    const initial = initialAroundTheClockState(clockConfig).seats[0]!;
    return foldSeatSteps(darts, initial, (state, observation) =>
      applyAroundTheClockDart(state, observation, rules),
    );
  },
  BOBS27(config, darts) {
    const bobs27Config = config as unknown as Parameters<
      typeof applyBobs27Dart
    >[0];
    const seatedConfig = config as Parameters<typeof initialBobs27State>[0];
    const initial = initialBobs27State(seatedConfig).seats[0]!;
    return foldSeatSteps(darts, initial, (state, observation) =>
      applyBobs27Dart(bobs27Config, state, observation),
    );
  },
};

/**
 * Groups `rows` by session (first-appearance order), sorts each session's
 * rows by `(turnSequence, dartNumber)` and walks it through its own game's
 * reducer (phase-4 decision 3). A session is skipped, and `skippedSessions`
 * incremented, rather than guessed, whenever the fold cannot replay it
 * (phase-4 decision 4): its game has no walker, its snapshot does not decode
 * (`snapshotOf`), its row count differs from `sessionDartCount`, or the
 * reducer throws (a dart fed after a terminal state).
 */
export function sessionSteps(rows: readonly DartFoldRow[]): {
  sessions: SessionSteps<unknown>[];
  skippedSessions: number;
} {
  const bySession = new Map<string, DartFoldRow[]>();
  for (const row of rows) {
    const sessionRows = bySession.get(row.sessionId) ?? [];
    sessionRows.push(row);
    bySession.set(row.sessionId, sessionRows);
  }

  const sessions: SessionSteps<unknown>[] = [];
  let skippedSessions = 0;

  for (const sessionRows of bySession.values()) {
    const ordered = [...sessionRows].sort(
      (a, b) => a.turnSequence - b.turnSequence || a.dartNumber - b.dartNumber,
    );
    const first = ordered[0]!;
    const walker = WALKERS[first.gameTypeKey];
    const snapshot = walker
      ? snapshotOf(first.rulesetVersionKey, first.configuration)
      : null;

    if (
      !walker ||
      snapshot === null ||
      ordered.length !== first.sessionDartCount
    ) {
      skippedSessions += 1;
      continue;
    }

    try {
      const steps = walker(oneSeatConfig(snapshot), ordered.map(observationOf));
      sessions.push({
        sessionId: first.sessionId,
        rulesetVersionKey: first.rulesetVersionKey,
        configuration: first.configuration,
        bucketStart: first.bucketStart,
        bucketEnd: first.bucketEnd,
        steps,
      });
    } catch {
      skippedSessions += 1;
    }
  }

  return { sessions, skippedSessions };
}
