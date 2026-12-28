import { describe, it, expect, vi } from "vitest";
import type { Alpine } from "alpinejs";
import { registerRouteData } from "@lib/client/alpine/register-route-data";
import { checkoutMap } from "@lib/training/trivia/checkout-map.data";
import { checkoutTriviaPlay } from "@lib/training/trivia/checkout-trivia-play.data";
import { quickSubtractPlay } from "@lib/training/trivia/quick-subtract-play.data";
import { routinePlay } from "@lib/training/routines/routine-play.data";
import { routineDetail } from "@lib/training/routines/routine-detail.data";
import { trainingIndex } from "@lib/training/routines/training-index.data";
import { statisticsRoutines } from "@lib/training/routines/statistics-routines.data";
import { scoreTrendSection } from "@lib/stats/sections/score-trend.data";
import { gameHeatmapSection } from "@lib/stats/sections/game-heatmap.data";
import { personalBestFinishSection } from "@lib/stats/sections/personal-best-finish.data";
import { gameCompletionSection } from "@lib/stats/sections/game-completion.data";
import { gameSessionList } from "@lib/stats/sections/game-session-list.data";
import { gameVariations } from "@lib/stats/sections/game-variations.data";
import { doublesCardSection } from "@lib/stats/sections/doubles-card.data";
import { routineDoublesSection } from "@lib/stats/sections/routine-doubles.data";
import { routineSwitchingSection } from "@lib/stats/sections/routine-switching.data";
import { doublesTrainingCardSection } from "@lib/stats/sections/doubles-training-card.data";
import { trackGamesCardSection } from "@lib/stats/sections/track-games-card.data";
import { aceComparisonSection } from "@lib/stats/sections/ace-comparison.data";
import { checkoutCardsSection } from "@lib/stats/sections/checkout-cards.data";
import { checkoutComparisonSection } from "@lib/stats/sections/checkout-comparison.data";
import { marksSection } from "@lib/stats/sections/marks-section.data";
import { eliminationSection } from "@lib/stats/sections/elimination-section.data";
import { fivesSection } from "@lib/stats/sections/fives-section.data";
import { driftCardSection } from "@lib/stats/sections/drift-card.data";
import { preferenceCardSection } from "@lib/stats/sections/preference-card.data";
import { setupCardSection } from "@lib/stats/sections/setup-card.data";
import { trebleCardSection } from "@lib/stats/sections/treble-card.data";
import { x01Overview } from "@lib/stats/sections/x01-overview.data";
import { routineBuilder } from "@lib/training/routines/routine-builder.data";
import { schedulesIndex } from "@lib/training/schedules/schedules-index.data";
import { scheduleEditor } from "@lib/training/schedules/schedule-editor.data";
import { myScheduleForm } from "@lib/training/schedules/my-schedule.data";
import { trainingWeek } from "@lib/training/schedules/training-week.data";
import { homeSnapshot } from "@lib/home/home-snapshot.data";
import { profileSnapshot } from "@lib/profile/profile-snapshot.data";
import { resumeDeck } from "@lib/game/resume-deck.data";
import { starterStep } from "@lib/game/starter-step.data";
import { cricketSetup } from "@lib/game/cricket-setup.data";
import { cricketPlay } from "@lib/game/cricket-play.data";
import { tacticsSetup } from "@lib/game/tactics-setup.data";
import { tacticsPlay } from "@lib/game/tactics-play.data";
import { mickeyMouseSetup } from "@lib/game/mickey-mouse-setup.data";
import { mickeyMousePlay } from "@lib/game/mickey-mouse-play.data";
import { baseballSetup } from "@lib/game/baseball-setup.data";
import { baseballPlay } from "@lib/game/baseball-play.data";
import { killerSetup } from "@lib/game/killer-setup.data";
import { killerPlay } from "@lib/game/killer-play.data";
import { fivesSetup } from "@lib/game/fives-setup.data";
import { fivesPlay } from "@lib/game/fives-play.data";
import { bull500Setup } from "@lib/game/bull-500-setup.data";
import { bull500Play } from "@lib/game/bull-500-play.data";
import { gotchaSetup } from "@lib/game/gotcha-setup.data";
import { gotchaPlay } from "@lib/game/gotcha-play.data";
import { oversSetup } from "@lib/game/overs-setup.data";
import { oversPlay } from "@lib/game/overs-play.data";
import { knockoutSetup } from "@lib/game/knockout-setup.data";
import { knockoutPlay } from "@lib/game/knockout-play.data";
import { highAndLowSetup } from "@lib/game/high-and-low-setup.data";
import { highAndLowPlay } from "@lib/game/high-and-low-play.data";
import { shootOutSetup } from "@lib/game/shoot-out-setup.data";
import { shootOutPlay } from "@lib/game/shoot-out-play.data";
import { scramSetup } from "@lib/game/scram-setup.data";
import { scramPlay } from "@lib/game/scram-play.data";
import { steeplechaseSetup } from "@lib/game/steeplechase-setup.data";
import { steeplechasePlay } from "@lib/game/steeplechase-play.data";
import { mulliganSetup } from "@lib/game/mulligan-setup.data";
import { mulliganPlay } from "@lib/game/mulligan-play.data";
import { bingoDartsSetup } from "@lib/game/bingo-darts-setup.data";
import { bingoDartsPlay } from "@lib/game/bingo-darts-play.data";
import { shoveHapennySetup } from "@lib/game/shove-hapenny-setup.data";
import { shoveHapennyPlay } from "@lib/game/shove-hapenny-play.data";
import { noughtsAndCrossesSetup } from "@lib/game/noughts-and-crosses-setup.data";
import { noughtsAndCrossesPlay } from "@lib/game/noughts-and-crosses-play.data";
import { bowlsDartsSetup } from "@lib/game/bowls-darts-setup.data";
import { bowlsDartsPlay } from "@lib/game/bowls-darts-play.data";
import { lawnDartsSetup } from "@lib/game/lawn-darts-setup.data";
import { lawnDartsPlay } from "@lib/game/lawn-darts-play.data";
import { snookerDartsSetup } from "@lib/game/snooker-darts-setup.data";
import { snookerDartsPlay } from "@lib/game/snooker-darts-play.data";
import { battleshipDartsSetup } from "@lib/game/battleship-darts-setup.data";
import { battleshipDartsPlay } from "@lib/game/battleship-darts-play.data";
import { neighboursSetup } from "@lib/game/neighbours-setup.data";
import { neighboursPlay } from "@lib/game/neighbours-play.data";
import { tennisDartsSetup } from "@lib/game/tennis-darts-setup.data";
import { tennisDartsPlay } from "@lib/game/tennis-darts-play.data";
import { acesSetup } from "@lib/game/aces-setup.data";
import { acesPlay } from "@lib/game/aces-play.data";
import { blackjackDartsSetup } from "@lib/game/blackjack-darts-setup.data";
import { blackjackDartsPlay } from "@lib/game/blackjack-darts-play.data";
import { pokerDartsSetup } from "@lib/game/poker-darts-setup.data";
import { pokerDartsPlay } from "@lib/game/poker-darts-play.data";
import { indy500Setup } from "@lib/game/indy-500-setup.data";
import { indy500Play } from "@lib/game/indy-500-play.data";
import { castleSetup } from "@lib/game/castle-setup.data";
import { castlePlay } from "@lib/game/castle-play.data";
import { englishCricketSetup } from "@lib/game/english-cricket-setup.data";
import { englishCricketPlay } from "@lib/game/english-cricket-play.data";
import { hareAndHoundsSetup } from "@lib/game/hare-and-hounds-setup.data";
import { hareAndHoundsPlay } from "@lib/game/hare-and-hounds-play.data";
import { footballDartsSetup } from "@lib/game/football-darts-setup.data";
import { footballDartsPlay } from "@lib/game/football-darts-play.data";
import { warfareSetup } from "@lib/game/warfare-setup.data";
import { warfarePlay } from "@lib/game/warfare-play.data";
import { goldHuntSetup } from "@lib/game/gold-hunt-setup.data";
import { goldHuntPlay } from "@lib/game/gold-hunt-play.data";
import { golfDartsSetup } from "@lib/game/golf-darts-setup.data";
import { golfDartsPlay } from "@lib/game/golf-darts-play.data";
import { bowlingDartsSetup } from "@lib/game/bowling-darts-setup.data";
import { bowlingDartsPlay } from "@lib/game/bowling-darts-play.data";
import { dolfSetup } from "@lib/game/dolf-setup.data";
import { dolfPlay } from "@lib/game/dolf-play.data";
import { aceSetup } from "@lib/game/ace-setup.data";
import { acePlay } from "@lib/game/ace-play.data";
import { followTheLeaderSetup } from "@lib/game/follow-the-leader-setup.data";
import { followTheLeaderPlay } from "@lib/game/follow-the-leader-play.data";
import { prisonerSetup } from "@lib/game/prisoner-setup.data";
import { prisonerPlay } from "@lib/game/prisoner-play.data";

describe("registerRouteData", () => {
  it.each([
    ["cricketSetup", cricketSetup],
    ["cricketPlay", cricketPlay],
    ["tacticsSetup", tacticsSetup],
    ["tacticsPlay", tacticsPlay],
    ["mickeyMouseSetup", mickeyMouseSetup],
    ["mickeyMousePlay", mickeyMousePlay],
    ["baseballSetup", baseballSetup],
    ["baseballPlay", baseballPlay],
    ["killerSetup", killerSetup],
    ["killerPlay", killerPlay],
    ["fivesSetup", fivesSetup],
    ["fivesPlay", fivesPlay],
    ["bull500Setup", bull500Setup],
    ["bull500Play", bull500Play],
    ["gotchaSetup", gotchaSetup],
    ["gotchaPlay", gotchaPlay],
    ["oversSetup", oversSetup],
    ["oversPlay", oversPlay],
    ["knockoutSetup", knockoutSetup],
    ["knockoutPlay", knockoutPlay],
    ["highAndLowSetup", highAndLowSetup],
    ["highAndLowPlay", highAndLowPlay],
    ["shootOutSetup", shootOutSetup],
    ["shootOutPlay", shootOutPlay],
    ["scramSetup", scramSetup],
    ["scramPlay", scramPlay],
    ["steeplechaseSetup", steeplechaseSetup],
    ["steeplechasePlay", steeplechasePlay],
    ["mulliganSetup", mulliganSetup],
    ["mulliganPlay", mulliganPlay],
    ["bingoDartsSetup", bingoDartsSetup],
    ["bingoDartsPlay", bingoDartsPlay],
    ["shoveHapennySetup", shoveHapennySetup],
    ["shoveHapennyPlay", shoveHapennyPlay],
    ["noughtsAndCrossesSetup", noughtsAndCrossesSetup],
    ["noughtsAndCrossesPlay", noughtsAndCrossesPlay],
    ["bowlsDartsSetup", bowlsDartsSetup],
    ["bowlsDartsPlay", bowlsDartsPlay],
    ["lawnDartsSetup", lawnDartsSetup],
    ["lawnDartsPlay", lawnDartsPlay],
    ["snookerDartsSetup", snookerDartsSetup],
    ["snookerDartsPlay", snookerDartsPlay],
    ["battleshipDartsSetup", battleshipDartsSetup],
    ["battleshipDartsPlay", battleshipDartsPlay],
    ["neighboursSetup", neighboursSetup],
    ["neighboursPlay", neighboursPlay],
    ["tennisDartsSetup", tennisDartsSetup],
    ["tennisDartsPlay", tennisDartsPlay],
    ["acesSetup", acesSetup],
    ["acesPlay", acesPlay],
    ["blackjackDartsSetup", blackjackDartsSetup],
    ["blackjackDartsPlay", blackjackDartsPlay],
    ["pokerDartsSetup", pokerDartsSetup],
    ["pokerDartsPlay", pokerDartsPlay],
    ["indy500Setup", indy500Setup],
    ["indy500Play", indy500Play],
    ["castleSetup", castleSetup],
    ["castlePlay", castlePlay],
    ["englishCricketSetup", englishCricketSetup],
    ["englishCricketPlay", englishCricketPlay],
    ["hareAndHoundsSetup", hareAndHoundsSetup],
    ["hareAndHoundsPlay", hareAndHoundsPlay],
    ["footballDartsSetup", footballDartsSetup],
    ["footballDartsPlay", footballDartsPlay],
    ["warfareSetup", warfareSetup],
    ["warfarePlay", warfarePlay],
    ["goldHuntSetup", goldHuntSetup],
    ["goldHuntPlay", goldHuntPlay],
    ["golfDartsSetup", golfDartsSetup],
    ["golfDartsPlay", golfDartsPlay],
    ["bowlingDartsSetup", bowlingDartsSetup],
    ["bowlingDartsPlay", bowlingDartsPlay],
    ["dolfSetup", dolfSetup],
    ["dolfPlay", dolfPlay],
    ["aceSetup", aceSetup],
    ["acePlay", acePlay],
    ["followTheLeaderSetup", followTheLeaderSetup],
    ["followTheLeaderPlay", followTheLeaderPlay],
    ["prisonerSetup", prisonerSetup],
    ["prisonerPlay", prisonerPlay],
  ])("registers %s as an Alpine data factory", (name, factory) => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith(name, factory);
  });

  it("registers every page factory name exactly once across its groups", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    const names = data.mock.calls.map(([name]) => name as string);
    expect(new Set(names).size).toBe(names.length);
  });

  it("registers checkoutTriviaPlay as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("checkoutTriviaPlay", checkoutTriviaPlay);
    expect(data).toHaveBeenCalledWith("checkoutMap", checkoutMap);
  });

  it("registers quickSubtractPlay as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("quickSubtractPlay", quickSubtractPlay);
  });

  it("registers routinePlay as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("routinePlay", routinePlay);
  });

  it("registers routineDetail as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("routineDetail", routineDetail);
  });

  it("registers trainingIndex as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("trainingIndex", trainingIndex);
  });

  it("registers scoreTrendSection as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("scoreTrendSection", scoreTrendSection);
  });

  it("registers gameHeatmapSection as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("gameHeatmapSection", gameHeatmapSection);
  });

  it.each([
    ["gameCompletionSection", gameCompletionSection],
    ["personalBestFinishSection", personalBestFinishSection],
    ["gameSessionList", gameSessionList],
    ["gameVariations", gameVariations],
    ["x01Overview", x01Overview],
    ["trebleCardSection", trebleCardSection],
    ["driftCardSection", driftCardSection],
    ["doublesCardSection", doublesCardSection],
    ["doublesTrainingCardSection", doublesTrainingCardSection],
    ["routineDoublesSection", routineDoublesSection],
    ["routineSwitchingSection", routineSwitchingSection],
    ["trackGamesCardSection", trackGamesCardSection],
    ["aceComparisonSection", aceComparisonSection],
    ["checkoutComparisonSection", checkoutComparisonSection],
    ["checkoutCardsSection", checkoutCardsSection],
    ["marksSection", marksSection],
    ["eliminationSection", eliminationSection],
    ["fivesSection", fivesSection],
    ["preferenceCardSection", preferenceCardSection],
    ["setupCardSection", setupCardSection],
  ])("registers %s as an Alpine data factory", (name, factory) => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith(name, factory);
  });

  it("registers every statistics page factory in one pass", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    const names = data.mock.calls.map(([name]) => name);
    for (const name of [
      "statisticsRoutines",
      "scoreTrendSection",
      "gameHeatmapSection",
      "gameCompletionSection",
      "personalBestFinishSection",
      "gameSessionList",
      "gameVariations",
      "x01Overview",
      "trebleCardSection",
      "driftCardSection",
      "doublesCardSection",
      "doublesTrainingCardSection",
      "routineDoublesSection",
      "routineSwitchingSection",
      "trackGamesCardSection",
      "aceComparisonSection",
      "checkoutComparisonSection",
      "checkoutCardsSection",
      "marksSection",
      "eliminationSection",
      "fivesSection",
      "preferenceCardSection",
      "setupCardSection",
    ])
      expect(names.filter((n) => n === name)).toHaveLength(1);
  });

  it("registers statisticsRoutines as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("statisticsRoutines", statisticsRoutines);
  });

  it("registers routineBuilder as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("routineBuilder", routineBuilder);
  });

  it("registers schedulesIndex as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("schedulesIndex", schedulesIndex);
  });

  it("registers scheduleEditor as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("scheduleEditor", scheduleEditor);
  });

  it("registers myScheduleForm as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("myScheduleForm", myScheduleForm);
  });

  it("registers trainingWeek as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("trainingWeek", trainingWeek);
  });

  it("registers homeSnapshot as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("homeSnapshot", homeSnapshot);
  });

  it("registers resumeDeck as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("resumeDeck", resumeDeck);
  });

  it("registers starterStep as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("starterStep", starterStep);
  });

  it("registers profileSnapshot as an Alpine data factory", () => {
    const data = vi.fn();
    registerRouteData({ data } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("profileSnapshot", profileSnapshot);
  });
});
