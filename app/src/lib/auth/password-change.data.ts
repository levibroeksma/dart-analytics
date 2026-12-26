import { changePassword } from "@client/auth/password";
import { PASSWORD_MIN_LENGTH, passwordFailure } from "./password-failure";
import type { PasswordChangeForm, PasswordField } from "./types";

const EMPTY = { current: "", next: "", error: "", errorField: "" } as const;

/** Changes the password; a failure keeps what the player typed. */
async function savePassword(form: PasswordChangeForm): Promise<void> {
  if (!form.canSave) return;
  form.loading = true;
  form.error = "";
  form.errorField = "";
  try {
    await changePassword(form.current, form.next);
    Object.assign(form, EMPTY, { done: true });
  } catch (cause) {
    const { field, message } = passwordFailure(cause);
    form.errorField = field;
    form.error = message;
  } finally {
    form.loading = false;
  }
}

/**
 * The change-password sheet's scope. A `password-change-open` window event
 * opens it; closing drops what was typed.
 */
export function passwordChange() {
  return {
    isOpen: false,
    done: false,
    loading: false,
    error: "",
    errorField: "" as PasswordField,
    current: "",
    next: "",

    get canSave(): boolean {
      const longEnough = this.next.length >= PASSWORD_MIN_LENGTH;
      return !this.loading && this.current !== "" && longEnough;
    },

    open() {
      Object.assign(this, EMPTY, { done: false, isOpen: true });
    },

    close() {
      if (!this.loading) Object.assign(this, EMPTY, { isOpen: false });
    },

    save() {
      return savePassword(this);
    },
  };
}
