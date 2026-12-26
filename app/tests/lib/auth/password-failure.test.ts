import { describe, it, expect } from "vitest";
import { passwordFailure } from "@auth/password-failure";

/** The shape the Neon Auth client throws: its own code outside, Better Auth's inside. */
function thrown(code: string | undefined, status = 400) {
  return Object.assign(new Error("x"), {
    code: "validation_failed",
    error: { code, status },
  });
}

describe("passwordFailure", () => {
  it.each([
    ["INVALID_OTP", "code", "Wrong or expired code."],
    ["OTP_EXPIRED", "code", "Wrong or expired code."],
    ["USER_NOT_FOUND", "code", "Wrong or expired code."],
    ["TOO_MANY_ATTEMPTS", "code", "Too many tries. Send a new code."],
    ["INVALID_PASSWORD", "current", "Your current password is incorrect."],
    ["PASSWORD_TOO_SHORT", "new", "Use 8 to 128 characters."],
    ["PASSWORD_TOO_LONG", "new", "Use 8 to 128 characters."],
  ])("maps %s to the %s field", (code, field, message) => {
    expect(passwordFailure(thrown(code))).toEqual({ field, message });
  });

  it("reads the code of a plain returned error", () => {
    expect(passwordFailure({ code: "INVALID_OTP", status: 400 }).field).toBe(
      "code",
    );
  });

  it("blames no field when the server limits requests", () => {
    expect(passwordFailure(thrown(undefined, 429))).toEqual({
      field: "",
      message: "Too many tries. Wait a minute.",
    });
  });

  it.each([[new Error("fetch failed")], [thrown("SOMETHING_NEW")], [null]])(
    "falls back to a connection message",
    (error) => {
      expect(passwordFailure(error)).toEqual({
        field: "",
        message: "Could not reach the server. Try again.",
      });
    },
  );
});
