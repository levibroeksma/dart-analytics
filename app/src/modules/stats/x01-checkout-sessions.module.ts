import { toSnapshot } from "@lib/game/rulesets/config-codec";
import type { RulesetVersionKey, SeatFact } from "@lib/types";
import {
  fiveOhOneCheckoutVisits,
  oneTwentyOneCheckoutVisits,
  tuodCheckoutVisits,
} from "@modules/game/checkout-visits.module";
import type {
  CheckoutVisitTotals,
  EngineFacts,
  SessionCheckoutVisits,
  StageFact,
  StagedVisit,
  TurnFact,
  X01CheckoutDartRow,
} from "@modules/types";

type SessionRows = {
  rows: X01CheckoutDartRow[];
};

/**
 * Tags each visit with the stage its own seat turn belongs to. Every builder
 * in `checkout-visits.module.ts` maps `seatTurns` one-to-one in order, so
 * `visits[i]`'s stage is `seatTurns[i].stageClientKey`.
 */
function stageTag(
  visits: readonly CheckoutVisitTotals[],
  seatTurns: readonly TurnFact[],
  stages: readonly StageFact[],
): StagedVisit[] {
  const stageTypeByClientKey = new Map(
    stages.map((stageFact) => [stageFact.clientKey, stageFact.stageTypeKey]),
  );
  return visits.map((visit, index) => {
    const stageId = seatTurns[index]!.stageClientKey;
    return {
      ...visit,
      stageId,
      stageTypeKey: stageTypeByClientKey.get(stageId)!,
    };
  });
}

type LegStage = { sequence: number; parentClientKey: string | null };

/**
 * Play-order key of a leg: `[set sequence, leg sequence]` for a leg nested
 * under a SET, `[leg sequence, 0]` for a root leg (501_V2 sets; D443).
 */
function legOrderKey(
  stage: LegStage,
  setSequences: ReadonlyMap<string, number>,
): [number, number] {
  return stage.parentClientKey === null
    ? [stage.sequence, 0]
    : [setSequences.get(stage.parentClientKey) ?? 0, stage.sequence];
}

function compareKeys(a: [number, number], b: [number, number]): number {
  return a[0] - b[0] || a[1] - b[1];
}

/** Rebuilds one session's stage list, newest row wins nothing -- stages are unique by id. */
function stagesOf(
  rows: readonly X01CheckoutDartRow[],
  setSequences: ReadonlyMap<string, number>,
): StageFact[] {
  const byId = new Map<string, StageFact>();
  for (const row of rows) {
    if (byId.has(row.stageId)) continue;
    byId.set(row.stageId, {
      clientKey: row.stageId,
      stageTypeKey: row.stageTypeKey as StageFact["stageTypeKey"],
      parentClientKey: row.parentStageId,
      sequence: row.stageSequence,
    });
  }
  return [...byId.values()].sort((a, b) =>
    compareKeys(legOrderKey(a, setSequences), legOrderKey(b, setSequences)),
  );
}

/** A rebuilt turn alongside the stage its own `sequence` is relative to. */
type StagedTurn = {
  stage: LegStage;
  turn: TurnFact;
};

/**
 * Rebuilds one session's turns in play order, each carrying its own darts in
 * dart order. `totalScore` is the counted total the engine wrote, so a busted
 * visit arrives here as the zero it was recorded as.
 *
 * Ordered by `(legOrderKey, turnSequence)`, never by `turnSequence` alone:
 * `turns.sequence_number` restarts at 1 in every stage (both
 * `one-twenty-one.engine.module.ts` and `five-oh-one.engine.module.ts` write
 * `turnCountIn(stage) + 1`), so sorting on it alone interleaves the rounds of
 * a 121 session or the legs of a 501 one. `oneTwentyOneCheckoutVisits` and
 * `tuodCheckoutVisits` slice the log by array index (`turnsBeforeVisit`), so
 * an interleaved log folds every visit over a turn set holding future turns
 * and missing past ones. The sort is done here rather than left to the
 * repository's `ORDER BY` so this module is correct for any row order; the
 * SQL order is pinned by `statistics.repository.test.ts` as well.
 */
function turnsOf(
  rows: readonly X01CheckoutDartRow[],
  setSequences: ReadonlyMap<string, number>,
): TurnFact[] {
  const byId = new Map<string, StagedTurn>();
  for (const row of rows) {
    let staged = byId.get(row.turnId);
    if (!staged) {
      staged = {
        stage: {
          sequence: row.stageSequence,
          parentClientKey: row.parentStageId,
        },
        turn: {
          clientKey: row.turnId,
          stageClientKey: row.stageId,
          participantRef: row.participantId,
          sequence: row.turnSequence,
          completedAt: row.turnCompletedAt,
          totalScore: row.turnTotalScore,
          darts: [],
        },
      };
      byId.set(row.turnId, staged);
    }
    staged.turn.darts.push({
      sequence: row.dartNumber,
      intendedTargetNumber: null,
      intendedZoneKey: null,
      hitTargetNumber: row.hitTargetNumber,
      hitZoneKey: row.hitZoneKey,
      score: row.score,
      locationX: row.locationX,
      locationY: row.locationY,
    });
  }
  for (const staged of byId.values()) {
    staged.turn.darts.sort((a, b) => a.sequence - b.sequence);
  }
  return [...byId.values()]
    .sort(
      (a, b) =>
        compareKeys(
          legOrderKey(a.stage, setSequences),
          legOrderKey(b.stage, setSequences),
        ) || a.turn.sequence - b.turn.sequence,
    )
    .map((staged) => staged.turn);
}

/**
 * The session's stored configuration decoded back into the seated camelCase
 * snapshot its engine folds. `seats` is stored alongside the ruleset's own
 * snake_case fields and is already camelCase, so it is lifted out before the
 * codec runs and put back afterwards.
 *
 * `null` when the snapshot cannot be decoded at all: every ruleset schema is
 * `.strict()` with required fields (and TUOD's carries a `superRefine`), and
 * an unrecognised `ruleset_version_key` has no schema to parse against, so a
 * historical session whose stored snapshot has since drifted makes
 * `toSnapshot` throw. That throw is contained here rather than left to
 * propagate: `getStatisticsOverview` folds every X01 session in one batch, so
 * one undecodable snapshot would otherwise 500 the whole
 * `/api/statistics/overview` response -- every card on `/statistics`, not
 * just Checkout %.
 *
 * Exported for `session-steps.module.ts`'s `sessionSteps`, which decodes a
 * Singles/Shanghai/Around the Clock/Bob's 27 snapshot the same way (phase-4
 * decision 3) -- the one place this decode-or-null rule is implemented.
 */
export function snapshotOf(
  rulesetVersionKey: string,
  configuration: Record<string, unknown> | null,
): (Record<string, unknown> & { seats: readonly SeatFact[] }) | null {
  const { seats = [], ...wire } = (configuration ?? {}) as {
    seats?: readonly SeatFact[];
  } & Record<string, unknown>;
  try {
    return {
      ...(toSnapshot(rulesetVersionKey as RulesetVersionKey, wire) as Record<
        string,
        unknown
      >),
      seats,
    };
  } catch {
    return null;
  }
}

/** The owner's stand-in seat for a snapshot that names none. */
function soloSeat(participantRef: string): SeatFact {
  return {
    participantRef,
    displayName: "",
    sideKey: "A",
    participantTypeKey: "PLAYER",
  };
}

/**
 * A session `v_x01_checkout_darts` left-joins `exercise_configurations` and
 * never filters a miss, so a real session can carry no stored snapshot at
 * all. Without it there is no starting score for 501 and no ladder
 * configuration for TUOD or 121 -- nothing to replay, only something to
 * invent -- so such a session contributes no checkout visits rather than
 * guessing at a default. This is the same outcome the view it replaces
 * produced by accident (a starting score read as 0 makes every remaining
 * non-finishable, so `classifyDart` never counted a hit or a miss either);
 * this just says so directly instead of relying on that arithmetic coincidence.
 *
 * A snapshot that exists but no longer decodes is the same kind of session
 * and gets the same answer -- see `snapshotOf`. The `configuration === null`
 * check stays separate from it: "the session never stored one" and "the one
 * it stored no longer validates" are different facts about the data, and
 * only the second is a drift to be noticed, so only it reports `undecodable`.
 *
 * A snapshot that decodes but names no seats is a third shape: a routine
 * GAME step stores its step configuration with no `seats` (`startGameStep`),
 * and so do historical sessions. 121 and TUOD fold their seat list to derive
 * each visit's opening remaining/target, so a solo seat is synthesised for
 * the owner (`sideKey` `"A"`, as `session/create.ts` seats a solo
 * participant) -- the fold is per seat over the owner's own turns, so no
 * other seat can change it, the same stand-in `session-steps.module.ts` uses.
 *
 * The first row's `participantId` is taken as *the* participant, which is
 * sound for two reasons neither of which is visible from this module:
 * `session-seats.service.ts` allows exactly one `PLAYER` seat per session,
 * and `v_x01_checkout_darts` filters `p.player_id = es.player_id`, so every
 * row a session contributes here belongs to its owner. Do not "fix" this
 * into a per-participant grouping without changing one of those two first.
 */
function visitsForSession(
  rows: readonly X01CheckoutDartRow[],
  setSequences: ReadonlyMap<string, number>,
): {
  visits: StagedVisit[];
  undecodable: boolean;
} {
  const first = rows[0];
  if (!first || first.configuration === null) {
    return { visits: [], undecodable: false };
  }

  const config = snapshotOf(first.rulesetVersionKey, first.configuration);
  if (config === null) return { visits: [], undecodable: true };

  return {
    visits: foldVisits(rows, first, config, setSequences),
    undecodable: false,
  };
}

function foldVisits(
  rows: readonly X01CheckoutDartRow[],
  first: X01CheckoutDartRow,
  config: NonNullable<ReturnType<typeof snapshotOf>>,
  setSequences: ReadonlyMap<string, number>,
): StagedVisit[] {
  const facts: EngineFacts = {
    stages: stagesOf(rows, setSequences),
    turns: turnsOf(rows, setSequences),
  };
  const participantRef = first.participantId;
  const seated = {
    ...config,
    seats: config.seats.length > 0 ? config.seats : [soloSeat(participantRef)],
  };
  const seatTurns = facts.turns.filter(
    (turn) => turn.participantRef === participantRef,
  );

  if (first.gameTypeKey === "501") {
    return stageTag(
      fiveOhOneCheckoutVisits(seatTurns, Number(config.startingScore ?? 0)),
      seatTurns,
      facts.stages,
    );
  }
  if (first.gameTypeKey === "TUOD") {
    return stageTag(
      tuodCheckoutVisits(
        seatTurns,
        facts,
        seated as Parameters<typeof tuodCheckoutVisits>[2],
        participantRef,
      ),
      seatTurns,
      facts.stages,
    );
  }
  return stageTag(
    oneTwentyOneCheckoutVisits(
      seatTurns,
      facts.stages,
      facts.turns,
      seated as Parameters<typeof oneTwentyOneCheckoutVisits>[3],
      participantRef,
    ),
    seatTurns,
    facts.stages,
  );
}

/** `StagedVisit`'s stage tag, stripped back off for a caller that only needs the totals. */
function toCheckoutVisitTotals(visit: StagedVisit): CheckoutVisitTotals {
  return {
    startingRemaining: visit.startingRemaining,
    countedTotal: visit.countedTotal,
    darts: visit.darts,
  };
}

/**
 * Every X01 session `v_x01_checkout_darts` returns, folded through the same
 * builders the live result modals use -- one entry per session, in the order
 * its first row appears in `rows`, each visit kept with the stage it was
 * played in. A session `visitsForSession` skips still gets an entry, with an
 * empty `visits` list, so a caller folding per session sees it happened
 * rather than losing it silently; `undecodable` marks the ones skipped for a
 * drifted snapshot.
 */
export function sessionCheckoutVisits(
  rows: readonly X01CheckoutDartRow[],
  setSequences: ReadonlyMap<string, number> = new Map(),
): SessionCheckoutVisits[] {
  const bySession = new Map<string, SessionRows>();
  for (const row of rows) {
    const bucket = bySession.get(row.sessionId) ?? { rows: [] };
    bucket.rows.push(row);
    bySession.set(row.sessionId, bucket);
  }
  return [...bySession.entries()].map(([sessionId, bucket]) => {
    const first = bucket.rows[0]!;
    return {
      sessionId,
      gameTypeKey: first.gameTypeKey,
      rulesetVersionKey: first.rulesetVersionKey,
      ...visitsForSession(bucket.rows, setSequences),
    };
  });
}

/**
 * Every checkout visit the player owns, across every X01 session
 * `v_x01_checkout_darts` returns, so the career number can never disagree
 * with the per-game ones. Built off `sessionCheckoutVisits`, with the stage
 * tag it adds stripped back off.
 */
export function checkoutVisitsFromRows(
  rows: readonly X01CheckoutDartRow[],
  setSequences: ReadonlyMap<string, number> = new Map(),
): CheckoutVisitTotals[] {
  return sessionCheckoutVisits(rows, setSequences)
    .flatMap((session) => session.visits)
    .map(toCheckoutVisitTotals);
}

/**
 * `checkoutVisitsFromRows`, each visit tagged with the session it was played
 * in, for a reader that must name the session behind a figure (#638).
 */
export function checkoutVisitsWithSession(
  rows: readonly X01CheckoutDartRow[],
  setSequences: ReadonlyMap<string, number> = new Map(),
): (CheckoutVisitTotals & { sessionId: string })[] {
  return sessionCheckoutVisits(rows, setSequences).flatMap((session) =>
    session.visits.map((visit) => ({
      ...toCheckoutVisitTotals(visit),
      sessionId: session.sessionId,
    })),
  );
}
