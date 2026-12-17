import { describe, expect, it } from "vitest";
import { loadsOn } from "@lib/client/alpine/store-routes";

describe("loadsOn", () => {
  it.each([
    ["/games/501/setup", "settings", true],
    ["/games", "settings", true],
    ["/profile", "settings", true],
    ["/profile/", "settings", true],
    ["/", "settings", false],
    ["/statistics", "settings", false],
    ["/training", "settings", false],
    ["/gamesx", "settings", false],
    ["/games/501/setup", "profile", true],
    ["/profile", "profile", true],
    ["/", "profile", false],
    ["/training/routines/play", "profile", false],
  ])("%s loads %s: %s", (path, store, expected) => {
    expect(loadsOn(path, store as "settings" | "profile")).toBe(expected);
  });
});
