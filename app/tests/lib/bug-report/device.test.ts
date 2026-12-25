// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { deviceLabel, isInstalled } from "@lib/bug-report/device";

describe("deviceLabel", () => {
  it.each([
    [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 19_2 like Mac OS X) AppleWebKit/605",
      "iPhone, iOS 19.2",
    ],
    ["Mozilla/5.0 (Linux; Android 16; Pixel 9)", "Android 16"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "Mac"],
    ["curl", "Unknown device"],
  ])("reads %s as %s", (userAgent, label) => {
    expect(deviceLabel(userAgent)).toBe(label);
  });
});

describe("isInstalled", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([true, false])(
    "follows the standalone display mode: %s",
    (matches) => {
      vi.stubGlobal("matchMedia", () => ({ matches }));
      expect(isInstalled()).toBe(matches);
    },
  );
});
