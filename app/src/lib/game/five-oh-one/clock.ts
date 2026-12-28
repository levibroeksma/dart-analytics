import type { FiveOhOnePlayContext } from "@lib/types";

/** Finishes and uploads a Speed 501 run whose upload never landed before a reload. */
export async function uploadEndedSpeedRun(
  screen: FiveOhOnePlayContext,
): Promise<void> {
  if (!screen.hasActiveSession || !screen.isSpeed()) return;
  if (!screen.engine?.isComplete()) return;
  screen.finished = true;
  screen.completionStatus = "pending";
  await screen.uploadAndCompleteSession();
}
