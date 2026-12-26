import type { authStore } from "@stores/auth.store";

type AuthStore = ReturnType<typeof authStore>;

/** The field a failed password request is about; "" when it is about none. */
export type PasswordField = "" | "code" | "current" | "new";

export type PasswordFailure = { field: PasswordField; message: string };

/** What saving a new password reads from and writes to the sheet. */
export type PasswordChangeForm = {
  readonly canSave: boolean;
  loading: boolean;
  done: boolean;
  current: string;
  next: string;
  error: string;
  errorField: PasswordField;
};

export type LoginStep = "login" | "email" | "code";

export type LoginFormContext = {
  step: LoginStep;
  email: string;
  password: string;
  code: string;
  newPassword: string;
  error: string;
  errorField: PasswordField;
  notice: string;
  loading: boolean;
  readonly canReset: boolean;
  $store: { auth: Pick<AuthStore, "signIn"> };
  init(): void;
  go(step: LoginStep): void;
  sendCode(): Promise<void>;
  reset(): Promise<void>;
  submit(): Promise<void>;
};

export type LogoutButtonContext = {
  loading: boolean;
  $store: { auth: Pick<AuthStore, "signOut"> };
  submit(): Promise<void>;
};

export type VerifiedAuth = {
  authUserId: string;
  /** Optional display-name claim, used only by provisioning (D76). */
  name?: string;
  /** Optional email claim, the reply address of a bug report. */
  email?: string;
};
