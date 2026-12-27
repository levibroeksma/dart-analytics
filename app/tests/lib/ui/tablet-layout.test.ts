import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TABLET_QUERY, isTablet } from "@lib/ui/tablet-layout";

afterEach(() => vi.unstubAllGlobals());

describe("isTablet", () => {
  it.each([true, false])("answers what the media query does: %s", (matches) => {
    const matchMedia = vi.fn(() => ({ matches }));
    vi.stubGlobal("matchMedia", matchMedia);
    expect(isTablet()).toBe(matches);
    expect(matchMedia).toHaveBeenCalledWith(TABLET_QUERY);
  });

  it("is false without matchMedia", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(isTablet()).toBe(false);
  });

  it("uses the same condition as the tablet classes", () => {
    const css = readFileSync(
      new URL("../../../src/styles/global.css", import.meta.url),
      "utf8",
    );
    expect(css).toContain(
      `@custom-variant tablet {\n  @media ${TABLET_QUERY} {`,
    );
  });
});
