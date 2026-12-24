import type { RoutineGameStepHook } from "./types";

/** The capture pair every routine step records under (01-Routines.md §13). */
export const ROUTINE_CAPTURE_MODE_KEY = "ANALYTICS";
export const ROUTINE_INPUT_MODE_KEY = "VISUAL_BOARD";

/**
 * The `VALIDATION_FAILED` reason a step whose ruleset resolves no hook fails
 * with, shared by the builder's write check and the start-of-routine check so
 * one refusal reads the same from both (01-Routines.md §11).
 */
export const GAME_NOT_ROUTINE_ELIGIBLE = "game not routine-eligible";

/**
 * Games a routine may run as a step, collected from `games/*.game-step.ts`:
 * those with a native timed mode, so the step timer is the game's own
 * duration and expiry ends the game the way its standalone timer would (spec
 * §5.2). A game without a file there is not eligible, whatever its
 * capabilities say.
 */
export const ROUTINE_GAME_STEPS: Record<string, RoutineGameStepHook> =
  Object.fromEntries(
    Object.values(
      import.meta.glob<RoutineGameStepHook>("./games/*.game-step.ts", {
        eager: true,
        import: "default",
      }),
    ).map((hook) => [hook.rulesetVersionKey, hook]),
  );

export function routineGameStepHook(
  rulesetVersionKey: string | null,
): RoutineGameStepHook | undefined {
  return rulesetVersionKey ? ROUTINE_GAME_STEPS[rulesetVersionKey] : undefined;
}
