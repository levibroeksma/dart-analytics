import { describe, it, expect } from "vitest";
import { z } from "zod";
import {
  bandedBoardVersions,
  createBandedBoardValidator,
  createThreeDartValidator,
  rejectFirstTurn,
  threeDartVersions,
  unbandedSingleIssue,
} from "@services/rulesets/three-dart.validator";
import type { DartFactInput } from "@routes/types";

const TestConfig = z.object({ rounds: z.number() }).strict();

const validator = createThreeDartValidator({
  label: "Test Game",
  configSchema: TestConfig,
  dartlessIssue: (clientKey) => `turn ${clientKey} needs darts`,
});

const hitDart: DartFactInput = {
  sequence: 1,
  intendedTargetNumber: null,
  intendedZoneKey: null,
  hitTargetNumber: 1,
  hitZoneKey: "SINGLE",
  score: 1,
  locationX: null,
  locationY: null,
};

function batchWithTurns(darts: DartFactInput[][]) {
  return {
    stages: [
      {
        clientKey: "block-1",
        stageTypeKey: "EXERCISE_BLOCK",
        parentClientKey: null,
        sequence: 1,
        turns: darts.map((turnDarts, i) => ({
          clientKey: `t${i + 1}`,
          participantRef: "p1",
          sequence: i + 1,
          totalScore: turnDarts.reduce((total, dart) => total + dart.score, 0),
          kept: false,
          completedAt: null,
          darts: turnDarts,
        })),
      },
    ],
  };
}

describe("threeDartVersions", () => {
  it("gives each version its own schema over the game's one batch rule", () => {
    const versions = threeDartVersions({
      label: "Test Game",
      dartlessIssue: (clientKey) => `turn ${clientKey} needs darts`,
    });
    const first = versions(TestConfig);
    const second = versions(TestConfig.extend({ target: z.number() }));
    const modes = {
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    };
    const config = { rounds: 3, target: 51 };
    expect(first.validateConfig({ config, ...modes }).valid).toBe(false);
    expect(second.validateConfig({ config, ...modes }).valid).toBe(true);
    for (const version of [first, second])
      expect(
        version.validateBatch({
          config,
          batch: batchWithTurns([[]]),
          existingTurnCounts: {},
        }),
      ).toMatchObject({ valid: false, issues: ["turn t1 needs darts"] });
  });
});

describe("createThreeDartValidator — validateConfig", () => {
  it("accepts RECREATIONAL + DETAILED_DARTS", () => {
    const result = validator.validateConfig({
      config: { rounds: 20 },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(true);
  });

  it("accepts ANALYTICS + VISUAL_BOARD", () => {
    const result = validator.validateConfig({
      config: { rounds: 20 },
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(result.valid).toBe(true);
  });

  it("names the label in the rejection for an unsupported mode pair", () => {
    const result = validator.validateConfig({
      config: { rounds: 20 },
      captureModeKey: "ANALYTICS",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
    expect(JSON.stringify(result)).toContain("Test Game V1 only supports");
  });

  it("runs the caller's own schema, strictness included", () => {
    const result = validator.validateConfig({
      config: { rounds: 20, extra: true },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
    });
    expect(result.valid).toBe(false);
  });
});

describe("createThreeDartValidator — validateBatch", () => {
  it("accepts turns carrying dart rows with non-negative scores", () => {
    const result = validator.validateBatch({
      config: { rounds: 20 },
      batch: batchWithTurns([[hitDart]]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(true);
  });

  it("rejects a dartless turn with the caller's own message", () => {
    const result = validator.validateBatch({
      config: { rounds: 20 },
      batch: batchWithTurns([[]]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(false);
    expect(JSON.stringify(result)).toContain("turn t1 needs darts");
  });

  it("rejects a dart with a negative score", () => {
    const result = validator.validateBatch({
      config: { rounds: 20 },
      batch: batchWithTurns([[{ ...hitDart, score: -1 }]]),
      existingTurnCounts: {},
    });
    expect(result.valid).toBe(false);
  });

  it("checks the dartless rule before branching on capture mode", () => {
    const result = validator.validateBatch({
      config: { rounds: 20 },
      batch: batchWithTurns([[]]),
      existingTurnCounts: {},
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(result.valid).toBe(false);
    expect(JSON.stringify(result)).toContain("turn t1 needs darts");
  });
});

describe("createThreeDartValidator — maxDartsPerTurn", () => {
  const capped = createThreeDartValidator({
    label: "Capped",
    configSchema: TestConfig,
    dartlessIssue: (clientKey) => `turn ${clientKey} needs darts`,
    maxDartsPerTurn: 3,
  });
  const darts = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ ...hitDart, sequence: i + 1 }));
  const run = (count: number) =>
    capped.validateBatch({
      config: { rounds: 1 },
      batch: batchWithTurns([darts(count)]),
      existingTurnCounts: {},
    });

  it("accepts a turn at the cap", () => {
    expect(run(3).valid).toBe(true);
  });

  it("rejects a turn past the cap, naming the ruleset", () => {
    expect(run(4)).toEqual({
      valid: false,
      code: "VALIDATION_FAILED",
      issues: ["turn t1 holds 4 darts — a Capped visit is at most 3"],
    });
  });
});

describe("createBandedBoardValidator", () => {
  const banded = createBandedBoardValidator({
    label: "Banded",
    configSchema: TestConfig,
    dartlessIssue: (clientKey) => `turn ${clientKey} needs darts`,
  });

  it("accepts board capture only, naming the ruleset", () => {
    expect(
      banded.validateConfig({
        config: { rounds: 1 },
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      }).valid,
    ).toBe(true);
    expect(
      banded.validateConfig({
        config: { rounds: 1 },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      }),
    ).toEqual({
      valid: false,
      issues: ["Banded V1 only supports ANALYTICS + VISUAL_BOARD"],
    });
  });

  it("rejects a dart in the unbanded SINGLE zone", () => {
    expect(
      banded.validateBatch({
        config: { rounds: 1 },
        batch: batchWithTurns([[hitDart]]),
        existingTurnCounts: {},
      }),
    ).toEqual({
      valid: false,
      code: "VALIDATION_FAILED",
      issues: [
        "dart 1 in turn t1 is an unbanded SINGLE — Banded needs the inner or outer single",
      ],
    });
  });
});

describe("bandedBoardVersions", () => {
  it("gives every version its own config over the same board-only rules", () => {
    const versions = bandedBoardVersions({
      label: "Banded",
      dartlessIssue: (clientKey) => `turn ${clientKey} needs darts`,
    });
    const valid = (
      version: ReturnType<typeof versions>,
      inputModeKey: "VISUAL_BOARD" | "DETAILED_DARTS",
    ) =>
      version.validateConfig({
        config: { rounds: 1 },
        captureModeKey: "ANALYTICS",
        inputModeKey,
      }).valid;
    const first = versions(TestConfig);
    expect(valid(first, "VISUAL_BOARD")).toBe(true);
    expect(valid(first, "DETAILED_DARTS")).toBe(false);
    expect(
      valid(versions(z.object({ lives: z.number() }).strict()), "VISUAL_BOARD"),
    ).toBe(false);
  });
});

describe("rejectFirstTurn", () => {
  it("names only the first turn at fault, in batch order", () => {
    expect(
      rejectFirstTurn(
        batchWithTurns([[], [hitDart], [hitDart]]) as any,
        (turn) =>
          turn.darts.length > 0 ? `${turn.clientKey} has darts` : null,
      ),
    ).toEqual({
      valid: false,
      code: "VALIDATION_FAILED",
      issues: ["t2 has darts"],
    });
  });

  it("returns null when every turn passes", () => {
    expect(
      rejectFirstTurn(batchWithTurns([[hitDart]]) as any, () => null),
    ).toBeNull();
  });
});

describe("unbandedSingleIssue", () => {
  it("names the ruleset for a keypad SINGLE and passes a banded one", () => {
    const issueOf = unbandedSingleIssue("Big Bull");
    const turnOf = (darts: DartFactInput[]) =>
      batchWithTurns([darts]).stages[0]!.turns[0]! as any;

    expect(issueOf(turnOf([hitDart]))).toBe(
      "dart 1 in turn t1 is an unbanded SINGLE — Big Bull needs the inner or outer single",
    );
    expect(
      issueOf(turnOf([{ ...hitDart, hitZoneKey: "INNER_SINGLE" }])),
    ).toBeNull();
  });
});
