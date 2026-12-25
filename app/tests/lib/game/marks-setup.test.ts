import { describe, expect, it } from "vitest";
import { marksSetupController } from "@lib/game/marks-setup";

describe("marksSetupController", () => {
  const setup = marksSetupController({
    gameTypeKey: "CRICKET",
    versions: { solo: "CRICKET_V1", duel: "CRICKET_V2", timed: "CRICKET_V3" },
    playHref: "/games/cricket/play",
    label: "Cricket",
  });

  it("opens untimed, with the minutes left to the default", () => {
    expect(setup.durationType).toBe("UNTIMED");
    expect(setup.durationValue).toBeNull();
  });
});
