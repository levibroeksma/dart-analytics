import type { PasswordFailure } from "./types";

/** Neon Auth's own limits on a password's length. */
export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

const WRONG_CODE: PasswordFailure = {
  field: "code",
  message: "Wrong or expired code.",
};
const BAD_LENGTH: PasswordFailure = {
  field: "new",
  message: `Use ${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters.`,
};
const RATE_LIMITED: PasswordFailure = {
  field: "",
  message: "Too many tries. Wait a minute.",
};
const UNREACHABLE: PasswordFailure = {
  field: "",
  message: "Could not reach the server. Try again.",
};

/** What each Better Auth error code tells the player. */
const FAILURES: Record<string, PasswordFailure> = {
  INVALID_OTP: WRONG_CODE,
  OTP_EXPIRED: WRONG_CODE,
  USER_NOT_FOUND: WRONG_CODE,
  TOO_MANY_ATTEMPTS: {
    field: "code",
    message: "Too many tries. Send a new code.",
  },
  INVALID_PASSWORD: {
    field: "current",
    message: "Your current password is incorrect.",
  },
  PASSWORD_TOO_SHORT: BAD_LENGTH,
  PASSWORD_TOO_LONG: BAD_LENGTH,
};

type RawFailure = { code?: string; status?: number };

/**
 * The field at fault and a short message for a failed password request. The
 * Neon Auth client replaces `code` with its own coarser one and keeps the
 * response body, with Better Auth's code, under `error`.
 */
export function passwordFailure(cause: unknown): PasswordFailure {
  const outer = cause as (RawFailure & { error?: RawFailure }) | null;
  const raw = outer?.error ?? outer;
  if (raw?.status === 429) return RATE_LIMITED;
  return FAILURES[raw?.code ?? ""] ?? UNREACHABLE;
}
