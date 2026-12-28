import { sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { inRolledBackTx, uuid, type Db } from "./fixtures/itest-db";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");

/** The rolled-back transaction every service call runs in; `null` outside one. */
let current: Db | null = null;

function openTx(): Db {
  if (current === null) throw new Error("called outside inRolledBackTx");
  return current;
}

vi.mock("@db/client", () => ({
  getDb: openTx,
  withTransaction: <T>(body: (tx: Db) => Promise<T>) => body(openTx()),
}));

const training = await import("@services/training-session.service");
const stats = await import("@services/statistics/routines");

const PLAYER = uuid(0xa3001);
const ROUTINE = uuid(0xa3002);
/** The three server-seeded exercises, then Switching, which has no seed. */
const STEP_TYPES = [
  "RANDOM_CHECKOUT",
  "DOUBLE_DOWN",
  "RANDOM_TARGETS",
  "SWITCHING",
];
const MINUTES_PER_STEP = 10;

async function seedRoutine(db: Db): Promise<void> {
  await db.execute(sql`
    INSERT INTO players (id, auth_user_id, display_name, created_at, updated_at)
    VALUES (${PLAYER}, 'seeded-step-identity', 'Seeded Step Player', now(), now())`);
  await db.execute(sql`
    INSERT INTO routine_templates (id, player_id, name, created_at, updated_at)
    VALUES (${ROUTINE}, ${PLAYER}, 'Seeded Steps', now(), now())`);
  for (const [index, typeKey] of STEP_TYPES.entries()) {
    await db.execute(sql`
      INSERT INTO routine_steps (
        id, routine_template_id, exercise_template_id, sequence_number,
        duration_type_id, duration_value, created_at
      )
      SELECT ${uuid(0xa3010 + index)}, ${ROUTINE}, xt.id, ${index + 1},
        (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'),
        ${MINUTES_PER_STEP}, now()
      FROM exercise_templates xt
      JOIN exercise_types et ON et.id = xt.exercise_type_id
      WHERE et.implementation_key = ${typeKey} AND xt.is_system_template
      ORDER BY xt.id
      LIMIT 1`);
  }
}

/** Starts the routine and every step through the services, then completes it all; returns the drawn seeds. */
async function runRoutine(db: Db): Promise<unknown[]> {
  const started = await training.startTraining(PLAYER, ROUTINE);
  if (!started.ok) throw new Error(JSON.stringify(started));
  const { activityId, steps } = started.data;
  for (const { sequenceNumber } of steps) {
    const step = await training.startTrainingStep(
      PLAYER,
      activityId,
      sequenceNumber,
    );
    if (!step.ok) throw new Error(JSON.stringify(step));
    await db.execute(sql`
      UPDATE exercise_sessions
      SET completed_at = clock_timestamp(),
        status_id = (SELECT id FROM game_statuses WHERE implementation_key = 'COMPLETED')
      WHERE id = ${step.data.sessionId}`);
  }
  const completed = await training.completeTraining(PLAYER, activityId);
  if (!completed.ok) throw new Error(JSON.stringify(completed));
  return steps.map((step) => step.configuration.drawSeed);
}

describe("routine step identity of seeded exercises (#1706)", () => {
  it("counts two runs of one routine as two sessions of each step", async () => {
    await inRolledBackTx(
      async (db) => {
        await seedRoutine(db);
        const first = await runRoutine(db);
        const second = await runRoutine(db);
        expect(first.slice(0, 3)).not.toEqual(second.slice(0, 3));

        const header = await stats.getRoutineHeader(PLAYER, ROUTINE);
        if (!header.ok) throw new Error(JSON.stringify(header));
        expect(
          header.data.steps.map((step) => [
            step.exerciseTypeKey,
            step.sessionCount,
          ]),
        ).toEqual(STEP_TYPES.map((typeKey) => [typeKey, 2]));
      },
      (db) => {
        current = db;
      },
    );
  });
});
