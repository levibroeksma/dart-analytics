import { boardInputData } from "@lib/game/board-input.data";
import type { StepAdapter } from "@lib/interfaces";
import type { RoutinePlayContext } from "@lib/types";
import {
  dartEngineMethods,
  dartRecorders,
  emptyEngineSlots,
  openDartEngine,
} from "./play/dart-engines";
import { exerciseReadouts } from "./play/exercise-readouts";
import { routineFlowMethods } from "./play/routine-flow";
import { visitPreviewMethods } from "./play/visit-preview";
import { routineStartErrorMessage } from "./routine-start-error";

let self: RoutinePlayContext;

/** The page's entry point, called by Alpine once the instance is bound. */
const initMethods = {
  async init(this: RoutinePlayContext) {
    self = this;
    this.loading = true;
    this.error = "";
    try {
      await this.startRequestedRoutine();
    } catch (err) {
      this.error = routineStartErrorMessage(err);
    } finally {
      this.loading = false;
    }
  },
};

export function routinePlay() {
  return {
    loading: false,
    error: "",
    activityId: null,
    routineName: "",
    steps: [],
    currentSessionId: null,
    currentParticipantRef: null,
    training: null,
    ...emptyEngineSlots(),
    stepTimer: null,
    stepRemainingSeconds: 0,
    warmUpTimer: null,
    timerPaused: false,
    hiddenTurnKey: null as string | null,
    hiddenTimer: null as ReturnType<typeof setTimeout> | null,
    warmUpElapsedSeconds: 0,
    warmUpConfiguration: null,
    stepConfiguration: null,
    stepDetail: "",
    adapter: null as StepAdapter | null,
    game: null,
    sessionClock: null,
    blockingSession: null,
    blockingError: "",
    resolvingBlockingSession: false,
    openRoutine: null,
    openRoutineError: "",
    resolvingOpenRoutine: false,
    stepSummaries: [],
    routineFinished: false,
    routineReady: false,
    confirmingReady: false,
    completionStatus: "pending" as
      "pending" | "saving" | "succeeded" | "failed",
    completionError: "",
    ...dartRecorders(),
    ...boardInputData(
      (observation) => {
        const open = openDartEngine(self);
        if (open) self[open[1]](observation);
      },
      () => self.activeDartEngine()?.facts().turns ?? [],
    ),
    ...dartEngineMethods,
    ...visitPreviewMethods,
    ...exerciseReadouts,
    ...routineFlowMethods,
    ...initMethods,
  };
}
