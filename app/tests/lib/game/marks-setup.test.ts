import { describe, expect, it } from "vitest";
import { MARKS_FORMATS } from "@lib/game/marks-options.data";
import { marksSetupController } from "@lib/game/marks-setup";

describe("marksSetupController", () => {
  const setup = marksSetupController({
    gameTypeKey: "CRICKET",
    versions: { solo: "CRICKET_V1", duel: "CRICKET_V2", timed: "CRICKET_V3" },
    playHref: "/games/cricket/play",
    label: "Cricket",
  });

  it("opens on the first format, untimed, with the default minutes ready", () => {
    expect(setup.durationType).toBe(MARKS_FORMATS[0].value);
    expect(setup.durationValue).toBe(10);
  });

  it("offers close-out and time", () => {
    expect(MARKS_FORMATS.map((format) => format.value)).toEqual([
      "UNTIMED",
      "MINUTES",
    ]);
  });
});
