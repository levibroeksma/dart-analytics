/**
 * A note that a reset code is on its way. iOS may close the home-screen app
 * while the player reads the mail; the note lets it reopen on the code step.
 * It holds the address and the time only.
 */
const STORAGE_KEY = "darts.pending-reset";
const MAX_AGE_MS = 10 * 60_000;

export function rememberPendingReset(email: string): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ email, sentAt: Date.now() }),
    );
  } catch {
    return;
  }
}

export function forgetPendingReset(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
}

/** The address a code went to in the last ten minutes, else "". */
export function pendingResetEmail(): string {
  try {
    const note = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (note && Date.now() - note.sentAt < MAX_AGE_MS) return note.email;
  } catch {
    return "";
  }
  forgetPendingReset();
  return "";
}
