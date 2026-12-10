import { describe, expect, it } from "vitest";
import { trebleShares } from "@lib/stats/x01/aim-pictures";
import { SHARE_CLASS } from "@lib/stats/x01/aim-share-class";

describe("SHARE_CLASS", () => {
  it("gives every treble-split segment its own colour", () => {
    const shares = trebleShares({
      aim: "TREBLE:20",
      darts: 10,
      treble: 0.2,
      single: 0.2,
      left: 0.2,
      right: 0.2,
      other: 0.2,
    });
    const classes = shares.map((share) =>
      new Function("share", `return ${SHARE_CLASS}`)(share),
    );
    expect(shares).toHaveLength(5);
    expect(classes.every((name) => typeof name === "string")).toBe(true);
    expect(new Set(classes).size).toBe(5);
  });
});
