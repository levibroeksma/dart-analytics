import { expect, it } from "vitest";
import { aroundTheClockProgress } from "@modules/game/progress/around-the-clock-progress";
import { battleProgress } from "@modules/game/progress/battle-progress";
import { boardOrderProgress } from "@modules/game/progress/board-order-progress";
import { closingGamesProgress } from "@modules/game/progress/closing-progress";
import { courtSportsProgress } from "@modules/game/progress/court-sports-progress";
import { duelProgress } from "@modules/game/progress/duel-progress";
import { eliminationProgress } from "@modules/game/progress/elimination-progress";
import { fieldSportsProgress } from "@modules/game/progress/field-sports-progress";
import { finishingProgress } from "@modules/game/progress/finishing-progress";
import { fiveOhOneProgress } from "@modules/game/progress/five-oh-one-progress";
import { laneSportsProgress } from "@modules/game/progress/lane-sports-progress";
import { marksProgress } from "@modules/game/progress/marks-progress";
import { raceProgress } from "@modules/game/progress/race-progress";
import { roundsProgress } from "@modules/game/progress/rounds-progress";
import { SUMMARIZERS } from "@modules/game/progress/progress-registry";

it("holds every family's versions, each listed by one family only", () => {
  const listed = [
    aroundTheClockProgress,
    battleProgress,
    boardOrderProgress,
    closingGamesProgress,
    courtSportsProgress,
    duelProgress,
    eliminationProgress,
    fieldSportsProgress,
    finishingProgress,
    fiveOhOneProgress,
    laneSportsProgress,
    marksProgress,
    raceProgress,
    roundsProgress,
  ].flatMap(Object.keys);
  expect(new Set(listed).size).toBe(listed.length);
  expect(Object.keys(SUMMARIZERS).sort()).toEqual(listed.sort());
});
