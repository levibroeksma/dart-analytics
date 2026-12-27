// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { searchParamFromLocation } from "@lib/location";

afterEach(() => vi.unstubAllGlobals());

describe("searchParamFromLocation", () => {
  it("reads a present param", () => {
    history.replaceState(null, "", "/training/routine?id=3");
    expect(searchParamFromLocation("id")).toBe("3");
  });

  it("is null when absent", () => {
    history.replaceState(null, "", "/training/routine");
    expect(searchParamFromLocation("id")).toBeNull();
  });

  it("is null when blank", () => {
    history.replaceState(null, "", "/training/routine?id=%20");
    expect(searchParamFromLocation("id")).toBeNull();
  });

  it("is null outside a browser", () => {
    vi.stubGlobal("window", undefined);
    expect(searchParamFromLocation("id")).toBeNull();
  });
});
