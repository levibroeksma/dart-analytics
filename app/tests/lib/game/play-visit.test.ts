import { describe, expect, it, vi } from "vitest";

vi.mock("@client/api/sessions");

import { aroundTheClockPlay } from "@lib/game/around-the-clock-play.data";
import { baseballPlay } from "@lib/game/baseball-play.data";
import { blackjackDartsPlay } from "@lib/game/blackjack-darts-play.data";
import { castlePlay } from "@lib/game/castle-play.data";
import { englishCricketPlay } from "@lib/game/english-cricket-play.data";
import { followTheLeaderPlay } from "@lib/game/follow-the-leader-play.data";
import { footballDartsPlay } from "@lib/game/football-darts-play.data";
import { hareAndHoundsPlay } from "@lib/game/hare-and-hounds-play.data";
import { indy500Play } from "@lib/game/indy-500-play.data";
import { killerPlay } from "@lib/game/killer-play.data";
import { oneTwentyOnePlay } from "@lib/game/one-twenty-one-play.data";
import { prisonerPlay } from "@lib/game/prisoner-play.data";
import { scoreTrainingPlay } from "@lib/game/score-training-play.data";
import { scramPlay } from "@lib/game/scram-play.data";
import { shanghaiPlay } from "@lib/game/shanghai-play.data";
import { shootOutPlay } from "@lib/game/shoot-out-play.data";
import { shoveHapennyPlay } from "@lib/game/shove-hapenny-play.data";
import { steeplechasePlay } from "@lib/game/steeplechase-play.data";
import { tennisDartsPlay } from "@lib/game/tennis-darts-play.data";
import { tuodPlay } from "@lib/game/tuod-play.data";
import { warfarePlay } from "@lib/game/warfare-play.data";
import { bull500PreviewSegments } from "@lib/game/bull-500-seats";
import { doublesPathPreviewSegments } from "@lib/game/doubles-path-play";
import { fiveOhOneConfirms } from "@lib/game/five-oh-one/confirms";
import { fiveOhOneVisits } from "@lib/game/five-oh-one/visits";
import { singlesPreviewSegments } from "@lib/game/singles-training-preview";
import type { FiveOhOnePlayContext, SinglesConfigSnapshot } from "@lib/types";
import type { DartObservation, TurnFact } from "@modules/types";

const TREBLE_20 = {
  intendedTargetNumber: 20,
  intendedZoneKey: "TREBLE",
  hitTargetNumber: 20,
  hitZoneKey: "TREBLE",
};
const TURNS = [
  { clientKey: "t1", participantRef: "p1", darts: [TREBLE_20] },
] as unknown as TurnFact[];
const SINGLES = {
  targetOrder: [20],
  pointsSingle: 1,
  pointsDouble: 2,
  pointsTreble: 3,
} as unknown as SinglesConfigSnapshot;

describe("every play page", () => {
  it.each<[string, () => object]>([
    ["around-the-clock", aroundTheClockPlay],
    ["baseball", baseballPlay],
    ["blackjack-darts", blackjackDartsPlay],
    ["castle", castlePlay],
    ["english-cricket", englishCricketPlay],
    ["follow-the-leader", followTheLeaderPlay],
    ["football-darts", footballDartsPlay],
    ["hare-and-hounds", hareAndHoundsPlay],
    ["indy-500", indy500Play],
    ["killer", killerPlay],
    ["one-twenty-one", oneTwentyOnePlay],
    ["prisoner", prisonerPlay],
    ["score-training", scoreTrainingPlay],
    ["scram", scramPlay],
    ["shanghai", shanghaiPlay],
    ["shoot-out", shootOutPlay],
    ["shove-hapenny", shoveHapennyPlay],
    ["steeplechase", steeplechasePlay],
    ["tennis-darts", tennisDartsPlay],
    ["tuod", tuodPlay],
    ["warfare", warfarePlay],
  ])("%s commits, takes back, leaves and replays a visit", (_game, play) => {
    const page = play() as Record<string, unknown>;
    const missing = [
      "init",
      "recordDart",
      "undoVisit",
      "back",
      "abandonAndExit",
      "uploadAndCompleteSession",
      "playAgain",
    ].filter((name) => typeof page[name] !== "function");
    expect(missing).toEqual([]);
    expect(page).toMatchObject({ engine: null, finished: false });
  });
});

describe("the visit preview", () => {
  const previews: [string, (hidden: string | null) => { status: string }[]][] =
    [
      ["Bull 500", (hidden) => bull500PreviewSegments(TURNS, hidden, [20])],
      ["Doubles path", (hidden) => doublesPathPreviewSegments(TURNS, hidden)],
      ["Singles", (hidden) => singlesPreviewSegments(TURNS, SINGLES, hidden)],
    ];

  it.each(previews)("of %s clears with the visit it shows", (_game, read) => {
    const statuses = (hidden: string | null) =>
      read(hidden).map(({ status }) => status);
    expect(statuses(null)).toEqual(["hit", "empty", "empty"]);
    expect(statuses("t1")).toEqual(["empty", "empty", "empty"]);
  });
});

describe("a 501 dart held for the finish confirm", () => {
  it("is recorded when it is held and undone when the player cancels", async () => {
    const engine = {
      wouldComplete: () => true,
      record: vi.fn(),
      undo: vi.fn(),
      facts: () => ({ stages: [], turns: [] }),
    };
    const play = {
      ...fiveOhOneConfirms,
      ...fiveOhOneVisits,
      engine,
      finished: false,
      pendingDartObservation: null,
      showDoubleConfirm: false,
      showMatchFinishConfirm: false,
      hiddenTurnKey: null,
      $store: { game: { timerPaused: false, recordFacts: vi.fn() } },
    } as unknown as FiveOhOnePlayContext;
    await play.recordDart({} as DartObservation);
    expect(engine.record).toHaveBeenCalledOnce();
    expect(play.showMatchFinishConfirm).toBe(true);

    play.cancelMatchFinish();
    expect(engine.undo).toHaveBeenCalledOnce();
    expect(play.pendingDartObservation).toBeNull();
    expect(play.showMatchFinishConfirm).toBe(false);
  });
});
