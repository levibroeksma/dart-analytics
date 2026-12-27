import { describe, expect, it } from "vitest";
import * as rulesetTypes from "@lib/types";
import { REFINEMENT_CONTRACTS } from "@lib/game/rulesets/refinement-contract";

// Executes every boundary the refinement contract declares. Unlike a text
// scan over test sources, nothing here can be satisfied by a comment, a test
// title or a dummy assertion: each case runs safeParse against the real schema
// and asserts the real outcome, and every rejection must be attributed to the
// field the contract claims to cover.

const exportedSchemas: Record<string, unknown> = rulesetTypes;

describe("ruleset refinement contract", () => {
  it("declares at least one refined schema", () => {
    expect(REFINEMENT_CONTRACTS.length).toBeGreaterThan(0);
  });

  it("covers OneTwentyOneV2Config's TARGET/ROUNDS/MINUTES bounds", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("OneTwentyOneV2Config");
  });

  it("covers ScoreTrainingV2Config's duration, variant and target bounds", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("ScoreTrainingV2Config");
  });

  it("covers OneTwentyOneV3Config's TARGET/ROUNDS/MINUTES bounds", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("OneTwentyOneV3Config");
  });

  it("covers AroundTheClockV5Config's setting combinations", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("AroundTheClockV5Config");
  });

  it("covers Bull500V2Config's optional clock", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("Bull500V2Config");
  });

  it("covers the settings versions of Mulligan and Bingo Darts", () => {
    expect(REFINEMENT_CONTRACTS.map((contract) => contract.schemaName)).toEqual(
      expect.arrayContaining(["MulliganV2Config", "BingoDartsV2Config"]),
    );
  });

  it("covers TuodConfig's ROUNDS/MINUTES bounds", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("TuodConfig");
  });

  it("covers SinglesV2Config's target_order refinement", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("SinglesV2Config");
  });

  it("covers ShanghaiV3Config's range ordering refinement", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("ShanghaiV3Config");
  });

  it("covers ShanghaiV4Config's range, clock and win rule refinements", () => {
    const contract = REFINEMENT_CONTRACTS.find(
      (entry) => entry.schemaName === "ShanghaiV4Config",
    );
    expect(contract?.fields.map((field) => field.field).sort()).toEqual([
      "duration_value",
      "instant_win",
      "range_start",
    ]);
  });

  it("names ShanghaiV3Config's wire field, range_start, as the refined one", () => {
    const contract = REFINEMENT_CONTRACTS.find(
      (entry) => entry.schemaName === "ShanghaiV3Config",
    );
    expect(contract?.fields.map((field) => field.field)).toEqual([
      "range_start",
    ]);
  });

  it("covers FiveOhOneV2Config's legs, sets and win_by_two refinements", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("FiveOhOneV2Config");
  });

  it("covers SinglesV3Config's target_order refinement", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("SinglesV3Config");
  });

  it("covers SinglesV4Config's target_order and scoring_mode refinements", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("SinglesV4Config");
  });

  it("covers SinglesV5Config with V4's probes", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("SinglesV5Config");
  });

  it("covers AroundTheClockV2Config's UNTIMED/MINUTES bounds", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("AroundTheClockV2Config");
  });

  it("covers MulliganConfig's distinct-numbers refinement", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("MulliganConfig");
  });

  it("covers BingoDartsConfig's distinct-card refinements", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("BingoDartsConfig");
  });

  it("covers the 501 V3 match-or-clock rules", () => {
    const contract = REFINEMENT_CONTRACTS.find(
      ({ schemaName }) => schemaName === "FiveOhOneV3Config",
    );
    expect(contract?.fields.map(({ field }) => field)).toEqual([
      "duration_value",
      "legs",
      "sets",
      "win_by_two",
    ]);
  });

  it("covers DoublesTrainingV3Config's target_order refinement", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("DoublesTrainingV3Config");
  });

  it("covers DoublesTrainingV2Config's target_order refinement", () => {
    expect(
      REFINEMENT_CONTRACTS.map((contract) => contract.schemaName),
    ).toContain("DoublesTrainingV2Config");
  });

  it("probes the clock of both timed Bull 500 versions", () => {
    const names = REFINEMENT_CONTRACTS.map(({ schemaName }) => schemaName);
    expect(names).toEqual(
      expect.arrayContaining(["Bull500V2Config", "Bull500V3Config"]),
    );
  });

  for (const contract of REFINEMENT_CONTRACTS) {
    describe(contract.schemaName, () => {
      it("names a schema that types.ts actually exports under that name", () => {
        expect(exportedSchemas[contract.schemaName]).toBe(contract.schema);
      });

      it("declares at least one refined field", () => {
        expect(contract.fields.length).toBeGreaterThan(0);
      });

      for (const field of contract.fields) {
        describe(field.field, () => {
          it("declares both accepted and rejected boundaries", () => {
            expect(field.accept.length).toBeGreaterThan(0);
            expect(field.reject.length).toBeGreaterThan(0);
          });

          for (const probe of field.accept) {
            it(`accepts ${probe.label}`, () => {
              const result = contract.schema.safeParse(probe.config);
              expect(result.success).toBe(true);
            });
          }

          for (const probe of field.reject) {
            it(`rejects ${probe.label}`, () => {
              const result = contract.schema.safeParse(probe.config);
              expect(result.success).toBe(false);
              if (result.success) return;
              const blamedFields = result.error.issues.flatMap((issue) =>
                issue.path.map((segment) => String(segment)),
              );
              expect(blamedFields).toContain(field.field);
            });
          }
        });
      }
    });
  }
});
