import { marksSetupController } from "./marks-setup";

/** Tactics setup: alone V1, against the clock V3, with a guest V2. */
export function tacticsSetup() {
  return marksSetupController({
    gameTypeKey: "TACTICS",
    versions: { solo: "TACTICS_V1", duel: "TACTICS_V2", timed: "TACTICS_V3" },
    playHref: "/games/tactics/play",
    label: "Tactics",
  });
}
