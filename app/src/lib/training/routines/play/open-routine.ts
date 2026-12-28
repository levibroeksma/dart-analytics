import {
  abandonTraining,
  resumeTraining,
  startTraining,
} from "@client/api/training-sessions";
import type {
  ResumeTrainingResponseData,
  StartTrainingResponseData,
} from "@client/api/types";
import type { RoutinePlayContext } from "@lib/types";
import { routineIdFromLocation } from "../routine-route";
import { routineStartErrorMessage } from "../routine-start-error";
import { activeRoutineConflict } from "../step-session-conflict";
import { startedDateLabel } from "./started-label";

const SESSION_ALREADY_COMPLETED = "SESSION_ALREADY_COMPLETED";

/** Starting the requested routine, and settling one that is still open first. */
export const openRoutineMethods = {
  /**
   * Starts the routine the URL names. A routine the player already has open
   * is not an error: it is held in `openRoutine` for the modal, which offers
   * to resume or abandon it before anything new starts.
   */
  async startRequestedRoutine(this: RoutinePlayContext) {
    const routineTemplateId = routineIdFromLocation();
    if (!routineTemplateId) {
      this.error = "No routine selected.";
      return;
    }
    let result: StartTrainingResponseData;
    try {
      result = await startTraining({ routineTemplateId });
    } catch (err: unknown) {
      const open = activeRoutineConflict(err);
      if (!open) throw err;
      this.openRoutine = open;
      return;
    }
    await this.beginRoutine(result);
  },

  /**
   * When the open routine started, for the modal's own copy. Empty when the
   * server named no usable start time, so the sentence reads without it.
   */
  openRoutineStartedLabel(this: RoutinePlayContext): string {
    return startedDateLabel(this.openRoutine?.startedAt);
  },

  /**
   * Continues the open routine at its first unfinished step; the step that
   * was half played starts again. A routine whose steps had all finished is
   * closed by the server, so the requested one starts fresh instead. A
   * failed resume keeps the offer on screen for a retry.
   */
  async resumeOpenRoutine(this: RoutinePlayContext) {
    const open = this.openRoutine;
    if (!open || this.resolvingOpenRoutine) return;
    this.resolvingOpenRoutine = true;
    this.openRoutineError = "";
    let result: ResumeTrainingResponseData | null = null;
    try {
      result = await resumeTraining(open.activityId);
    } catch (err: unknown) {
      if ((err as { code?: string }).code !== SESSION_ALREADY_COMPLETED) {
        this.openRoutineError =
          "Could not resume that routine. Check your connection and try again.";
        this.resolvingOpenRoutine = false;
        return;
      }
    }
    this.openRoutine = null;
    try {
      if (result && result.completedStepCount < result.steps.length) {
        await this.beginRoutine(result, result.completedStepCount);
      } else {
        await this.startRequestedRoutine();
      }
    } catch (err: unknown) {
      this.error = routineStartErrorMessage(err);
    } finally {
      this.resolvingOpenRoutine = false;
    }
  },

  /**
   * Abandons the open routine and starts the requested one. Only the player
   * may end it — it can hold real darts — so nothing here runs on its own.
   * A failed abandon keeps the offer on screen for a retry.
   */
  async abandonOpenRoutine(this: RoutinePlayContext) {
    const open = this.openRoutine;
    if (!open || this.resolvingOpenRoutine) return;
    this.resolvingOpenRoutine = true;
    this.openRoutineError = "";
    try {
      await abandonTraining(open.activityId);
    } catch (err: unknown) {
      if ((err as { code?: string }).code !== SESSION_ALREADY_COMPLETED) {
        this.openRoutineError =
          "Could not abandon that routine. Check your connection and try again.";
        this.resolvingOpenRoutine = false;
        return;
      }
    }
    this.openRoutine = null;
    try {
      await this.startRequestedRoutine();
    } catch (err: unknown) {
      this.error = routineStartErrorMessage(err);
    } finally {
      this.resolvingOpenRoutine = false;
    }
  },
};
