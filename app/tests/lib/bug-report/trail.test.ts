// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  lastApiError,
  recordApiError,
  recordScreen,
  screenLabel,
  screenOptions,
  visitedScreens,
} from "@lib/bug-report/trail";

describe("bug report trail", () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("keeps the last 8 screens, without query strings, slashes at the end or reloads", () => {
    recordScreen("/games?players=2");
    recordScreen("/games/");
    expect(visitedScreens()).toEqual(["/games"]);
    recordScreen("/");
    expect(visitedScreens().at(-1)).toBe("/");
    for (let i = 0; i < 10; i++) recordScreen(`/s${i}`);
    expect(visitedScreens()).toHaveLength(8);
    expect(visitedScreens().at(-1)).toBe("/s9");
  });

  it("keeps the last failed request with its time", () => {
    expect(lastApiError()).toBeNull();
    const error = { code: "NOT_FOUND", method: "GET", requestId: "r1" };
    recordApiError({ ...error, path: "/api/sessions?limit=5" });
    expect(lastApiError()).toMatchObject({ ...error, path: "/api/sessions" });
    expect(lastApiError()?.at).toMatch(/^\d{4}-\d\d-\d\dT/);
  });

  it("reads as empty when storage is corrupt or blocked", () => {
    sessionStorage.setItem("bugReport.screens", "{");
    expect(visitedScreens()).toEqual([]);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => recordScreen("/games")).not.toThrow();
  });

  it.each([
    ["/", "Home"],
    ["/games", "Games"],
    ["/games/around-the-clock/play", "Around the clock, play"],
    ["/training/routines/play", "Routines, play"],
    ["/statistics", "Statistics"],
  ])("names %s %s", (path, label) => {
    expect(screenLabel(path)).toBe(label);
  });

  it("offers the newest screen first, once, without Profile and login", () => {
    const visited = ["/login", "/", "/games", "/", "/profile"];
    expect(screenOptions(visited).map(({ value }) => value)).toEqual([
      "/",
      "/games",
      "",
    ]);
  });
});
