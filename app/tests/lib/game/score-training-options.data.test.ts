import { describe, expect, it } from "vitest";
import {
  SCORE_TRAINING_FORMATS,
  SCORE_TRAINING_VARIANT_CAPTIONS,
  SCORE_TRAINING_VARIANT_OPTIONS,
  scoreTrainingVariantLabel,
} from "@lib/game/score-training-options.data";
import {
  isTimedVariant,
  variantVisits,
} from "@lib/game/rulesets/score-training-variants";
import {
  SCORE_TRAINING_VARIANTS,
  ScoreTrainingV2Config,
} from "@lib/game/rulesets/types";

describe("Score Training setup options", () => {
  it("offers every variant, Standard first, each with a caption", () => {
    expect(SCORE_TRAINING_VARIANT_OPTIONS.map(({ value }) => value)).toEqual([
      ...SCORE_TRAINING_VARIANTS,
    ]);
    expect(SCORE_TRAINING_VARIANT_OPTIONS[0].value).toBe("STANDARD");
    for (const variant of SCORE_TRAINING_VARIANTS) {
      expect(SCORE_TRAINING_VARIANT_CAPTIONS[variant]).not.toBe("");
    }
  });

  it("says which variants leave the keypad", () => {
    const boardOnly = SCORE_TRAINING_VARIANTS.filter((variant) =>
      SCORE_TRAINING_VARIANT_CAPTIONS[variant].includes(
        "Recreational mode plays in Analytics capture.",
      ),
    );
    expect(boardOnly).toEqual(["BIG_BULL", "MULTIPLE_COUNT_UP", "EAGLES_EYE"]);
  });

  it("offers only combinations SCORE_TRAINING_V2 accepts", () => {
    for (const variant of SCORE_TRAINING_VARIANTS) {
      const formats = SCORE_TRAINING_FORMATS.filter(
        ({ value }) => value === "ROUNDS" || isTimedVariant(variant),
      );
      for (const { value } of formats) {
        const parsed = ScoreTrainingV2Config.safeParse({
          duration_type: value,
          duration_value: variantVisits(variant) ?? 10,
          max_darts_per_turn: 3,
          max_visit_score: 180,
          variant,
          target_score: null,
        });
        expect(parsed.success, `${variant} ${value}`).toBe(true);
      }
    }
  });

  it("names a variant by its option label", () => {
    expect(scoreTrainingVariantLabel("EAGLES_EYE")).toBe("Eagle's Eye");
  });
});
