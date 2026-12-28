// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { checkoutReadouts } from "@lib/training/routines/play/checkout-readouts";
import { closingReadouts } from "@lib/training/routines/play/closing-readouts";
import { doublesReadouts } from "@lib/training/routines/play/doubles-readouts";
import { scoringReadouts } from "@lib/training/routines/play/scoring-readouts";
import { switchingReadouts } from "@lib/training/routines/play/switching-readouts";
import { visitPathReadouts } from "@lib/training/routines/play/visit-path-readouts";
import { currentStepMethods } from "@lib/training/routines/play/current-step";
import { dartEngineMethods } from "@lib/training/routines/play/dart-engines";
import { routineHeaderMethods } from "@lib/training/routines/play/header";
import { openRoutineMethods } from "@lib/training/routines/play/open-routine";
import { pauseStateMethods } from "@lib/training/routines/play/pause-state";
import { routineReadyMethods } from "@lib/training/routines/play/ready";
import { routineEndMethods } from "@lib/training/routines/play/routine-end";
import { sessionClockMethods } from "@lib/training/routines/play/session-clock";
import { stepFactsMethods } from "@lib/training/routines/play/step-facts";
import { stepFinishMethods } from "@lib/training/routines/play/step-finish";
import { stepStartMethods } from "@lib/training/routines/play/step-start";
import { stepTimerMethods } from "@lib/training/routines/play/step-timers";
import { visitPreviewMethods } from "@lib/training/routines/play/visit-preview";
import { warmUpMethods } from "@lib/training/routines/play/warm-up";
import { exerciseReadouts } from "@lib/training/routines/play/exercise-readouts";
import { routineFlowMethods } from "@lib/training/routines/play/routine-flow";

const READOUT_PARTS = [
  checkoutReadouts,
  closingReadouts,
  doublesReadouts,
  scoringReadouts,
  switchingReadouts,
  visitPathReadouts,
];

const METHOD_PARTS = [
  currentStepMethods,
  dartEngineMethods,
  routineHeaderMethods,
  openRoutineMethods,
  pauseStateMethods,
  routineReadyMethods,
  routineEndMethods,
  sessionClockMethods,
  stepFactsMethods,
  stepFinishMethods,
  stepStartMethods,
  stepTimerMethods,
  visitPreviewMethods,
  warmUpMethods,
];

const namesOf = (parts: object[]) => parts.flatMap(Object.keys);

describe("the routine play screen's parts", () => {
  it("name every method once, so no spread overrides another", () => {
    const names = namesOf([...READOUT_PARTS, ...METHOD_PARTS]);
    expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
  });

  it("are all composed", () => {
    expect(Object.keys(exerciseReadouts).sort()).toEqual(
      namesOf(READOUT_PARTS).sort(),
    );
    const composed = Object.keys(routineFlowMethods);
    const outside = namesOf(METHOD_PARTS).filter(
      (name) => !composed.includes(name),
    );
    expect(outside.sort()).toEqual([
      "activeDartEngine",
      "dartsThrown",
      "exerciseVisitLabels",
      "judgeExerciseDart",
      "previewSegments",
      "undoVisit",
      "visitMarkers",
    ]);
  });

  it("show a visit again once it is undone or its step ends", async () => {
    const hidden = () => ({ hiddenTurnKey: "t1", hiddenTimer: null });
    const undone = {
      ...hidden(),
      activeDartEngine: () => ({ undo: vi.fn() }),
    };
    dartEngineMethods.undoVisit.call(undone as never);
    expect(undone.hiddenTurnKey).toBeNull();

    const ended = {
      ...hidden(),
      currentSessionId: "s1",
      activityId: "a1",
      training: {},
      clearPause: vi.fn(),
      uploadCurrentStepFacts: vi.fn(async () => {
        throw new Error("offline");
      }),
      error: "",
    };
    await stepFinishMethods.completeCurrentStep.call(ended as never);
    expect(ended.hiddenTurnKey).toBeNull();
    expect(ended.error).not.toBe("");
  });
});
