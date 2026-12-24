import type { ScoreTrainingVariant } from "@lib/types";

/** Stop-mode choices of the variants that can be timed. */
export const SCORE_TRAINING_FORMATS = [
  { value: "ROUNDS", label: "Rounds" },
  { value: "MINUTES", label: "Time" },
];

export const SCORE_TRAINING_SOLO_HINT =
  "Time is solo only — with a guest or bot, play by rounds.";

/** The variant dropdown on the setup form, `SCORE_TRAINING_V1`'s game first. */
export const SCORE_TRAINING_VARIANT_OPTIONS: {
  value: ScoreTrainingVariant;
  label: string;
}[] = [
  { value: "STANDARD", label: "Standard" },
  { value: "BIG_BULL", label: "Big Bull" },
  { value: "MULTIPLE_COUNT_UP", label: "Multiple Count-Up" },
  { value: "EAGLES_EYE", label: "Eagle's Eye" },
  { value: "STREAK", label: "Streak" },
  { value: "UP_DOWN", label: "Up Down Count-Up" },
];

/** One line per variant under the dropdown: how it scores, and when it leaves the keypad. */
export const SCORE_TRAINING_VARIANT_CAPTIONS: Record<
  ScoreTrainingVariant,
  string
> = {
  STANDARD: "Every visit counts its board score.",
  BIG_BULL:
    "Inner singles and the outer bull score 50, the inner bull 70. Recreational mode plays in Analytics capture.",
  MULTIPLE_COUNT_UP:
    "Your second dart counts double, your third triple. Recreational mode plays in Analytics capture.",
  EAGLES_EYE:
    "Only the bull scores: 25 or 50. Recreational mode plays in Analytics capture.",
  STREAK: "20 visits. Your best 5 in a row are your result.",
  UP_DOWN:
    "Odd visits add, even visits subtract. Needs an opponent; an odd number of rounds gets one more.",
};

/** A variant's name as the setup form shows it. */
export function scoreTrainingVariantLabel(
  variant: ScoreTrainingVariant,
): string {
  return (
    SCORE_TRAINING_VARIANT_OPTIONS.find(({ value }) => value === variant)
      ?.label ?? ""
  );
}

/** The rules card on the Score Training setup form. */
export const SCORE_TRAINING_INFO = {
  title: "Scoring Training rules",
  description:
    "Score as many points as you can in the set amount of rounds or time. Pick a variant to change what counts, or set a target score to play for a pass or a fail. Try to set, and beat your personal best.",
};
