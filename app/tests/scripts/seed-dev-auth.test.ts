import { describe, it, expect } from "vitest";
import { isAlreadyExistsError } from "../../scripts/seed-dev-auth";

describe("isAlreadyExistsError", () => {
  it("detects existing user messages", () => {
    expect(isAlreadyExistsError("User already exists")).toBe(true);
  });

  it("returns false for other errors", () => {
    expect(isAlreadyExistsError("Network failure")).toBe(false);
  });
});

describe("seed-dev-auth client package", () => {
  it("imports its auth client from Neon's official @neon/auth package", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync("scripts/seed-dev-auth.ts", "utf8");

    expect(source).toContain('from "@neon/auth"');
    expect(source).not.toContain("@neondatabase/neon-js");
  });
});
