import { describe, expect, it } from "vitest";
import { withAlpha } from "@modules/ui/chart-alpha.module";

describe("withAlpha", () => {
  it("adds the opacity to an rgb color", () =>
    expect(withAlpha("rgb(0, 150, 255)", 0.35)).toBe(
      "rgba(0, 150, 255, 0.35)",
    ));

  it("replaces the opacity a color already has", () =>
    expect(withAlpha("rgba(0, 150, 255, 0.5)", 0.35)).toBe(
      "rgba(0, 150, 255, 0.35)",
    ));

  it("returns any other color unchanged", () =>
    expect(withAlpha("oklch(50% 0 0)", 0.35)).toBe("oklch(50% 0 0)"));
});
