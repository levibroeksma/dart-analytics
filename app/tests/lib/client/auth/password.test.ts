import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { authClient } from "@client/auth/client";
import {
  changePassword,
  requestResetCode,
  resetPassword,
} from "@client/auth/password";

const ok = { data: { success: true }, error: null } as never;

describe("password requests", () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(() => vi.useRealTimers());

  it("asks for a reset code by email", async () => {
    vi.mocked(authClient.forgetPassword.emailOtp).mockResolvedValue(ok);
    await requestResetCode("a@b.nl");
    expect(authClient.forgetPassword.emailOtp).toHaveBeenCalledWith({
      email: "a@b.nl",
    });
  });

  it("resets with the code and the new password", async () => {
    vi.mocked(authClient.emailOtp.resetPassword).mockResolvedValue(ok);
    await resetPassword("a@b.nl", "482931", "nine-darter");
    expect(authClient.emailOtp.resetPassword).toHaveBeenCalledWith({
      email: "a@b.nl",
      otp: "482931",
      password: "nine-darter",
    });
  });

  it("changes the password and signs other devices out", async () => {
    vi.mocked(authClient.changePassword).mockResolvedValue(ok);
    await changePassword("old", "nine-darter");
    expect(authClient.changePassword).toHaveBeenCalledWith({
      currentPassword: "old",
      newPassword: "nine-darter",
      revokeOtherSessions: true,
    });
  });

  it("rejects with an error the client returns instead of throwing", async () => {
    const error = { code: "INVALID_PASSWORD", status: 400 };
    vi.mocked(authClient.changePassword).mockResolvedValue({
      data: null,
      error,
    } as never);
    await expect(changePassword("old", "nine-darter")).rejects.toBe(error);
  });

  it("gives up on a request that never answers", async () => {
    vi.useFakeTimers();
    vi.mocked(authClient.forgetPassword.emailOtp).mockReturnValue(
      new Promise(() => undefined) as never,
    );
    const settled = expect(requestResetCode("a@b.nl")).rejects.toMatchObject({
      name: "TimeoutError",
    });
    await vi.advanceTimersByTimeAsync(20_000);
    await settled;
  });
});
