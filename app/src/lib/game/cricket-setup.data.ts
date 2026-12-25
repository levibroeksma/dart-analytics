import { marksSetupController } from "./marks-setup";

/** Cricket setup: alone V1, against the clock V3, with a guest or DartBot V2. */
export function cricketSetup() {
  return marksSetupController({
    gameTypeKey: "CRICKET",
    versions: { solo: "CRICKET_V1", duel: "CRICKET_V2", timed: "CRICKET_V3" },
    playHref: "/games/cricket/play",
    label: "Cricket",
  });
}
