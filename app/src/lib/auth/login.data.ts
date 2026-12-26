import { provision } from "@client/api/players";
import { authClient } from "@client/auth/client";
import { requestResetCode, resetPassword } from "@client/auth/password";
import { getErrorMessage } from "@client/errors";
import { PASSWORD_MIN_LENGTH, passwordFailure } from "./password-failure";
import {
  forgetPendingReset,
  pendingResetEmail,
  rememberPendingReset,
} from "./pending-reset";
import type { LoginFormContext, LoginStep, PasswordField } from "./types";

const CODE_LENGTH = 6;

/** Signs in, makes sure the player exists and goes to Home. */
async function enterApp(
  form: LoginFormContext,
  password: string,
): Promise<void> {
  await form.$store.auth.signIn(form.email, password);
  const session = await authClient.getSession();
  const displayName = session.data?.user?.name;
  await provision(displayName ? { displayName } : undefined);
  location.replace("/");
}

function clearMessages(form: LoginFormContext): void {
  form.error = "";
  form.errorField = "";
  form.notice = "";
}

function showFailure(form: LoginFormContext, cause: unknown): void {
  const { field, message } = passwordFailure(cause);
  form.errorField = field;
  form.error = message;
  form.loading = false;
}

/** Mails a code, a first one from the email step or a new one from the code step. */
async function sendResetCode(form: LoginFormContext): Promise<void> {
  if (form.loading) return;
  form.loading = true;
  clearMessages(form);
  form.email = form.email.trim();
  try {
    await requestResetCode(form.email);
  } catch (cause) {
    showFailure(form, cause);
    return;
  }
  rememberPendingReset(form.email);
  form.notice = form.step === "code" ? "New code sent." : "";
  form.code = "";
  form.step = "code";
  form.loading = false;
}

/**
 * Sets the new password, then signs in with it. Once the password is set the
 * code is spent, so a sign-in that fails leaves the player on the login step.
 */
async function resetAndEnter(form: LoginFormContext): Promise<void> {
  if (!form.canReset) return;
  form.loading = true;
  clearMessages(form);
  form.email = form.email.trim();
  const password = form.newPassword;
  try {
    await resetPassword(form.email, form.code, password);
  } catch (cause) {
    showFailure(form, cause);
    return;
  }
  forgetPendingReset();
  try {
    await enterApp(form, password);
  } catch (cause) {
    form.go("login");
    form.error = getErrorMessage(cause);
    form.loading = false;
  }
}

async function signInWithForm(form: LoginFormContext): Promise<void> {
  form.loading = true;
  form.error = "";
  try {
    await enterApp(form, form.password);
  } catch (err) {
    form.error = getErrorMessage(err);
    form.loading = false;
  }
}

/** Shows another step and drops what belonged to the last one. */
function showStep(form: LoginFormContext, step: LoginStep): void {
  clearMessages(form);
  form.code = "";
  form.newPassword = "";
  if (step === "login") forgetPendingReset();
  form.step = step;
}

/** The login card's scope: signing in, and resetting a forgotten password. */
export function loginForm() {
  return {
    step: "login" as LoginStep,
    email: "",
    password: "",
    code: "",
    newPassword: "",
    error: "",
    errorField: "" as PasswordField,
    notice: "",
    loading: false,

    get canReset(): boolean {
      const longEnough = this.newPassword.length >= PASSWORD_MIN_LENGTH;
      return !this.loading && this.code.length === CODE_LENGTH && longEnough;
    },

    init(this: LoginFormContext) {
      const email = pendingResetEmail();
      if (!email) return;
      this.email = email;
      this.step = "code";
    },

    go(this: LoginFormContext, step: LoginStep) {
      showStep(this, step);
    },

    sendCode(this: LoginFormContext) {
      return sendResetCode(this);
    },

    reset(this: LoginFormContext) {
      return resetAndEnter(this);
    },

    submit(this: LoginFormContext) {
      return signInWithForm(this);
    },
  };
}
