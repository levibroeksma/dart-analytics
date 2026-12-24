import type { StepAdapter } from "@lib/interfaces";
import type { RoutinePlayContext } from "@lib/types";

/** The summary a game step reports for a finished run whose results hold this one seat. */
export function summaryOf(step: StepAdapter, seat: object) {
  return step.summarise({
    game: { resultsSnapshot: { seats: [seat] } },
  } as unknown as RoutinePlayContext);
}
