import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@client/api/players", () => ({
  provision: vi.fn(),
  ProvisionError: class ProvisionError extends Error {
    constructor(
      public readonly code: string,
      message: string,
    ) {
      super(message);
      this.name = "ProvisionError";
    }
  },
}));

vi.mock("@client/auth/password", () => ({
  requestResetCode: vi.fn(),
  resetPassword: vi.fn(),
}));
vi.mock("@auth/pending-reset", () => ({
  pendingResetEmail: vi.fn(() => ""),
  rememberPendingReset: vi.fn(),
  forgetPendingReset: vi.fn(),
}));

import { provision } from "@client/api/players";
import { requestResetCode, resetPassword } from "@client/auth/password";
import {
  forgetPendingReset,
  pendingResetEmail,
  rememberPendingReset,
} from "@auth/pending-reset";
import { authClient } from "@client/auth/client";
import { loginForm } from "@auth/login.data";
import type { LoginFormContext } from "@auth/types";

describe("loginForm.submit", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(authClient.getSession).mockResolvedValue({
      data: { user: { name: "Levi" }, session: {} },
    });
  });

  it("calls provision after signIn and redirects", async () => {
    vi.mocked(provision).mockResolvedValue({
      playerId: "p1",
      authUserId: "a1",
      created: true,
    });
    const replace = vi.fn();
    vi.stubGlobal("location", { replace });

    const form = loginForm();
    (form as unknown as LoginFormContext).$store = {
      auth: {
        signIn: vi.fn().mockResolvedValue(undefined),
      },
    };
    form.email = "levi@broeksma.nl";
    form.password = "admin";

    await (form as unknown as LoginFormContext).submit();

    expect(provision).toHaveBeenCalledWith({ displayName: "Levi" });
    expect(replace).toHaveBeenCalledWith("/");

    vi.unstubAllGlobals();
  });

  it("sets error message on signIn failure", async () => {
    const form = loginForm();
    (form as unknown as LoginFormContext).$store = {
      auth: {
        signIn: vi
          .fn()
          .mockRejectedValue(new Error("Invalid email or password")),
      },
    };
    await (form as unknown as LoginFormContext).submit();
    expect(form.error).toBe("Email or password is incorrect.");
    expect(form.loading).toBe(false);
  });
});

function resetForm(signIn = vi.fn().mockResolvedValue(undefined)) {
  const form = loginForm() as unknown as LoginFormContext;
  form.$store = { auth: { signIn } };
  form.email = " levi@example.com ";
  return { form, signIn };
}

describe("loginForm password reset", () => {
  const replace = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("location", { replace });
    vi.mocked(authClient.getSession).mockResolvedValue({ data: null });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("starts on the login step", () => {
    const { form } = resetForm();
    vi.mocked(pendingResetEmail).mockReturnValue("");
    form.init();
    expect(form.step).toBe("login");
  });

  it("reopens on the code step while a code is on its way", () => {
    const { form } = resetForm();
    vi.mocked(pendingResetEmail).mockReturnValue("a@b.nl");
    form.init();
    expect(form).toMatchObject({ step: "code", email: "a@b.nl" });
  });

  it("sends a code to the trimmed address and asks for it", async () => {
    const { form } = resetForm();
    form.go("email");
    await form.sendCode();
    expect(requestResetCode).toHaveBeenCalledWith("levi@example.com");
    expect(rememberPendingReset).toHaveBeenCalledWith("levi@example.com");
    expect(form).toMatchObject({ step: "code", notice: "", loading: false });
  });

  it("confirms a second code and clears the old one", async () => {
    const { form } = resetForm();
    form.go("code");
    form.code = "111111";
    await form.sendCode();
    expect(form).toMatchObject({ code: "", notice: "New code sent." });
  });

  it("stays on the email step when the code cannot be sent", async () => {
    vi.mocked(requestResetCode).mockRejectedValue(new Error("fetch failed"));
    const { form } = resetForm();
    form.go("email");
    await form.sendCode();
    expect(form).toMatchObject({
      step: "email",
      loading: false,
      error: "Could not reach the server. Try again.",
    });
    expect(rememberPendingReset).not.toHaveBeenCalled();
  });

  it("ignores a second request while one is running", async () => {
    const { form } = resetForm();
    form.loading = true;
    await form.sendCode();
    expect(requestResetCode).not.toHaveBeenCalled();
  });

  it("can reset with six digits and eight characters", () => {
    const { form } = resetForm();
    form.code = "48293";
    form.newPassword = "nine-darter";
    expect(form.canReset).toBe(false);
    form.code = "482931";
    expect(form.canReset).toBe(true);
    form.newPassword = "short";
    expect(form.canReset).toBe(false);
  });

  it("resets, signs in with the new password and goes home", async () => {
    const { form, signIn } = resetForm();
    form.go("code");
    form.code = "482931";
    form.newPassword = "nine-darter";
    await form.reset();
    expect(resetPassword).toHaveBeenCalledWith(
      "levi@example.com",
      "482931",
      "nine-darter",
    );
    expect(forgetPendingReset).toHaveBeenCalled();
    expect(signIn).toHaveBeenCalledWith("levi@example.com", "nine-darter");
    expect(replace).toHaveBeenCalledWith("/");
  });

  it("marks the code on a wrong one", async () => {
    vi.mocked(resetPassword).mockRejectedValue({ code: "INVALID_OTP" });
    const { form, signIn } = resetForm();
    form.go("code");
    form.code = "482931";
    form.newPassword = "nine-darter";
    await form.reset();
    expect(form).toMatchObject({
      step: "code",
      errorField: "code",
      error: "Wrong or expired code.",
      loading: false,
    });
    expect(signIn).not.toHaveBeenCalled();
  });

  it("falls back to the login step when only the sign-in fails", async () => {
    const { form } = resetForm(vi.fn().mockRejectedValue(new Error("offline")));
    form.go("code");
    form.code = "482931";
    form.newPassword = "nine-darter";
    await form.reset();
    expect(form).toMatchObject({
      step: "login",
      newPassword: "",
      loading: false,
      error: "Could not reach the server. Try again.",
    });
  });

  it("going back to login drops the reset", () => {
    const { form } = resetForm();
    form.go("code");
    form.code = "482931";
    form.newPassword = "nine-darter";
    form.error = "x";
    form.go("login");
    expect(form).toMatchObject({ code: "", newPassword: "", error: "" });
    expect(forgetPendingReset).toHaveBeenCalled();
  });
});
