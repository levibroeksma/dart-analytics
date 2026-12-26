import { authClient } from "@client/auth/client";
import { withTimeout } from "@client/timeout";

/** A password request that has not answered by then is treated as failed. */
const PASSWORD_TIMEOUT_MS = 20_000;

/** Rejects with the client's error, whether it throws it or returns it. */
async function settled(request: Promise<{ error?: unknown }>): Promise<void> {
  const { error } = await withTimeout(request, PASSWORD_TIMEOUT_MS);
  if (error) throw error;
}

/** Mails a reset code. Succeeds for an address without an account too. */
export function requestResetCode(email: string): Promise<void> {
  return settled(authClient.forgetPassword.emailOtp({ email }));
}

/** Sets a new password with the mailed code; signs nobody in. */
export function resetPassword(
  email: string,
  code: string,
  password: string,
): Promise<void> {
  return settled(
    authClient.emailOtp.resetPassword({ email, otp: code, password }),
  );
}

/** Changes the signed-in player's password and signs other devices out. */
export function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  return settled(
    authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    }),
  );
}
