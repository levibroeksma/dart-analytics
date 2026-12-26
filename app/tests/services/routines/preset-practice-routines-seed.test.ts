import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ROUTINE_GAME_STEPS } from "@services/routines/game-step";

const sql = readFileSync(
  fileURLToPath(
    new URL(
      "../../../../database/seeds/20261226125941_preset_practice_routines.sql",
      import.meta.url,
    ),
  ),
  "utf8",
);

const WARM_UP_TEMPLATES = [
  "0199b000-0000-7000-8000-000000000001",
  "0199b000-0000-7000-8000-00000000000a",
  "01a2a959-3ef9-7f57-836a-b37b4f41e100",
];

/** The GAME templates the seed uses, with the ruleset each one pins. */
const GAME_TEMPLATES: Record<string, string> = {
  "0199b000-0000-7000-8000-000000000004": "TUOD_V1",
  "0199b000-0000-7000-8000-000000000005": "SCORE_TRAINING_V1",
  "0199b000-0000-7000-8000-000000000006": "121_V2",
  "01a2a94d-7154-7521-8f22-ad3f5a296bc7": "BOBS27_V3",
  "01a2a94d-7154-79c5-8770-8e556e6e0747": "501_V3",
  "01a2a998-1ef0-78f2-a663-d85ca0312745": "DOUBLES_TRAINING_V3",
};

const routines = [
  ...sql.matchAll(/\('([^']+)', NULL, '([^']+)', '([^']+)', TRUE/g),
].map(([, id, name, description]) => ({ id, name, description }));

const steps = [
  ...sql.matchAll(
    /\('[^']+', '([^']+)', '([^']+)', (\d+), \(SELECT[^)]+\), (\d+), NULL/g,
  ),
].map(([, routineId, templateId, sequence, minutes]) => ({
  routineId,
  templateId,
  sequence: Number(sequence),
  minutes: Number(minutes),
}));

describe("the preset practice routines seed", () => {
  it("holds nine routines and gives every step one of them", () => {
    expect(routines).toHaveLength(9);
    expect(steps).toHaveLength(39);
    const ids = routines.map((routine) => routine.id);
    expect(steps.every((step) => ids.includes(step.routineId))).toBe(true);
  });

  it.each(routines)(
    "$name opens with a 10-minute warm-up and lasts the minutes it names",
    ({ id, description }) => {
      const own = steps.filter((step) => step.routineId === id);
      expect(own.map((step) => step.sequence)).toEqual(
        own.map((_, index) => index + 1),
      );
      expect(WARM_UP_TEMPLATES).toContain(own[0].templateId);
      expect(own[0].minutes).toBe(10);
      const total = own.reduce((sum, step) => sum + step.minutes, 0);
      expect(total).toBeGreaterThanOrEqual(30);
      expect(total).toBeLessThanOrEqual(60);
      expect(description).toContain(`${total} minutes.`);
    },
  );

  it("keeps every game step inside its game's minute bounds", () => {
    const gameSteps = steps.filter((step) => step.templateId in GAME_TEMPLATES);
    expect(gameSteps).toHaveLength(12);
    for (const { templateId, minutes } of gameSteps) {
      const { min, max } =
        ROUTINE_GAME_STEPS[GAME_TEMPLATES[templateId]].minuteBounds;
      expect(minutes).toBeGreaterThanOrEqual(min);
      expect(minutes).toBeLessThanOrEqual(max);
    }
  });
});
