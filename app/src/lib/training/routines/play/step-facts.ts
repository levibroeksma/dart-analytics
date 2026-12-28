import { appendBatch } from "@client/api/sessions";
import { resolveSoloParticipantRef } from "@lib/training/exercises/solo-participant-upload";
import { buildEventsBatch } from "@modules/game/events.payload.module";
import type { RoutinePlayContext } from "@lib/types";

/** What the step's darts leave behind: the uploaded facts and the summary row. */
export const stepFactsMethods = {
  async uploadCurrentStepFacts(this: RoutinePlayContext) {
    const facts = this.adapter?.facts(this);
    if (!facts || !this.currentSessionId || !this.currentParticipantRef) {
      return;
    }
    const resolved = resolveSoloParticipantRef(
      facts,
      this.currentParticipantRef,
    );
    const batch = buildEventsBatch(resolved);
    const idempotencyKey = crypto.randomUUID();
    await appendBatch(this.currentSessionId, idempotencyKey, batch);
  },

  /**
   * Snapshots the step that just finished while its engine/game store is
   * still in memory — `advanceAfterStepCompletion` closes the adapter a
   * few lines later, and nothing re-reads it afterwards. Warm-Up's own
   * adapter always returns `null`, since it throws no darts.
   */
  captureStepSummary(this: RoutinePlayContext) {
    const summary = this.adapter?.summarise(this);
    if (summary) this.stepSummaries.push(summary);
  },
};
