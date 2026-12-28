import { describe, expect, it } from "vitest";
import { SessionApiError } from "@client/api/session-api-error";
import { isAlreadyCompleted, saveFailureCause } from "@lib/game/save-failure";

describe("saveFailureCause", () => {
  it("is empty without a code", () => {
    expect(saveFailureCause({ message: "offline" })).toBe("");
    expect(saveFailureCause({ code: 500 })).toBe("");
  });

  it("shows any other coded error with its own message, cut at 80", () => {
    expect(
      saveFailureCause({ code: "unexpected_failure", message: "HTTP 502" }),
    ).toBe(" (unexpected_failure: HTTP 502)");
    expect(
      saveFailureCause({ code: "X", message: "m".repeat(200) }),
    ).toHaveLength(" (X: )".length + 80);
  });

  it("shows an API refusal's code, never its message", () => {
    const refusal = Object.assign(
      Object.create(SessionApiError.prototype) as SessionApiError,
      { code: "UNAUTHORIZED", requestId: "7f3a91c2-aaaa" },
    );
    expect(saveFailureCause(refusal)).toBe(" (UNAUTHORIZED, ref 7f3a91c2)");
  });
});

describe("isAlreadyCompleted", () => {
  it("reads the code or the message", () => {
    const code = "SESSION_ALREADY_COMPLETED";
    expect(isAlreadyCompleted({ code })).toBe(true);
    expect(isAlreadyCompleted({ message: `409 ${code}` })).toBe(true);
    expect(isAlreadyCompleted({ code: "UNAUTHORIZED" })).toBe(false);
  });
});
