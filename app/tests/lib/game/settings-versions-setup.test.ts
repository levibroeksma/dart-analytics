import { beforeEach, describe, expect, it, vi } from "vitest";
import { followTheLeaderSetup } from "@lib/game/follow-the-leader-setup.data";
import { highAndLowSetup } from "@lib/game/high-and-low-setup.data";
import { knockoutSetup } from "@lib/game/knockout-setup.data";
import { oversSetup } from "@lib/game/overs-setup.data";
import { steeplechaseSetup } from "@lib/game/steeplechase-setup.data";
import { battleshipDartsSetup } from "@lib/game/battleship-darts-setup.data";
import { castleSetup } from "@lib/game/castle-setup.data";
import { mulliganSetup } from "@lib/game/mulligan-setup.data";
import { noughtsAndCrossesSetup } from "@lib/game/noughts-and-crosses-setup.data";
import { prisonerSetup } from "@lib/game/prisoner-setup.data";
import { scramSetup } from "@lib/game/scram-setup.data";
import { shootOutSetup } from "@lib/game/shoot-out-setup.data";
import { shoveHapennySetup } from "@lib/game/shove-hapenny-setup.data";
import { warfareSetup } from "@lib/game/warfare-setup.data";
import { englishCricketSetup } from "@lib/game/english-cricket-setup.data";
import { hareAndHoundsSetup } from "@lib/game/hare-and-hounds-setup.data";
import { golfDartsSetup } from "@lib/game/golf-darts-setup.data";
import { dolfSetup } from "@lib/game/dolf-setup.data";
import { footballDartsSetup } from "@lib/game/football-darts-setup.data";
import { tennisDartsSetup } from "@lib/game/tennis-darts-setup.data";
import { bowlsDartsSetup } from "@lib/game/bowls-darts-setup.data";
import { lawnDartsSetup } from "@lib/game/lawn-darts-setup.data";
import { snookerDartsSetup } from "@lib/game/snooker-darts-setup.data";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

type Factory = () => {
  settings: object;
  canStart(): boolean;
  start(): Promise<void>;
};

/** Starts a setup with two guests seated, or one in a 1v1 game, and the form's `settings`; returns the create call. */
async function started(
  setup: Factory,
  gameTypeKey: string,
  configuration: object,
  settings?: object,
  modes = { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" },
) {
  vi.mocked(sessionsApi.createSession).mockResolvedValue({
    sessionId: "sid",
    participants: [],
  } as never);
  const controller = setup();
  const ctx = {
    ...controller,
    settings: settings ?? controller.settings,
    guests: [{ displayName: "Alex" }, { displayName: "Sam" }],
    starterIndex: 0,
    presets: [
      {
        configurationTemplateId: "preset",
        gameTypeKey,
        name: gameTypeKey,
        description: null,
        configuration,
        isSystemTemplate: true,
      },
    ],
    $store: {
      game: {
        ...singleSlotRecords(),
        sessionId: null,
        reset: vi.fn(),
        startSession: vi.fn(),
      },
      settings: modes,
    },
  };
  if (!ctx.canStart()) ctx.guests.pop();
  await ctx.start();
  const [call] = vi.mocked(sessionsApi.createSession).mock.calls[0];
  if (call.config.source !== "template") throw new Error("no preset sent");
  return { key: call.rulesetVersionKey, overrides: call.config.overrides };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("location", { href: "" });
});

describe("setups under the settings versions", () => {
  it.each<[string, Factory, string, object, object, object]>([
    [
      "FOLLOW_THE_LEADER_V2",
      followTheLeaderSetup as never,
      "FOLLOW_THE_LEADER",
      { lives: 3 },
      { lives: "5", match: "ANY_RING", offHand: "EVERY_TARGET" },
      { lives: 5, match: "ANY_RING", off_hand: "EVERY_TARGET" },
    ],
    [
      "HIGH_AND_LOW_V2",
      highAndLowSetup as never,
      "HIGH_AND_LOW",
      { lives: 3 },
      { lives: "7", equalScore: "BEATS" },
      { lives: 7, equal_score: "BEATS" },
    ],
    [
      "KNOCKOUT_V2",
      knockoutSetup as never,
      "KNOCKOUT",
      { strikes: 3 },
      { strikes: "5", equalScore: "STRIKE", targetFrom: "LAST_VISIT" },
      { strikes: 5, equal_score: "STRIKE", target_from: "LAST_VISIT" },
    ],
    [
      "OVERS_V2",
      oversSetup as never,
      "OVERS",
      { lives: 3 },
      { lives: "2", direction: "UNDER" },
      { lives: 2, direction: "UNDER" },
    ],
    [
      "STEEPLECHASE_V2",
      steeplechaseSetup as never,
      "STEEPLECHASE",
      {},
      {
        fences: "7",
        clearWith: "ANY_SINGLE",
        visitsPerNumber: "4",
        finish: "EITHER_BULL",
      },
      {
        fences: 7,
        clear_with: "ANY_SINGLE",
        visits_per_number: 4,
        finish: "EITHER_BULL",
      },
    ],
    [
      "BATTLESHIP_DARTS_V2",
      battleshipDartsSetup as never,
      "BATTLESHIP_DARTS",
      {},
      { fleet: "SMALL" },
      { fleet: "SMALL" },
    ],
    [
      "CASTLE_V2",
      castleSetup as never,
      "CASTLE",
      { seat_numbers: [20, 19] },
      { bricks: "20", finishOnBull: true },
      { bricks: 20, finish_on_bull: true, seat_numbers: [20, 19] },
    ],
    [
      "MULLIGAN_V2",
      mulliganSetup as never,
      "MULLIGAN",
      { numbers: [20, 19, 18, 17, 16, 15] },
      { marksWith: "DOUBLE_OR_TREBLE", marksToClose: "2", order: "ANY" },
      {
        marks_with: "DOUBLE_OR_TREBLE",
        marks_to_close: 2,
        order: "ANY",
        numbers: [20, 19, 18, 17, 16, 15],
      },
    ],
    [
      "NOUGHTS_AND_CROSSES_V2",
      noughtsAndCrossesSetup as never,
      "NOUGHTS_AND_CROSSES",
      {},
      { grid: "DOUBLES" },
      { grid: "DOUBLES" },
    ],
    [
      "PRISONER_V2",
      prisonerSetup as never,
      "PRISONER",
      { darts: 3 },
      { darts: 3, advanceWith: "DOUBLE" },
      { darts: 3, advance_with: "DOUBLE" },
    ],
    [
      "SCRAM_V2",
      scramSetup as never,
      "SCRAM",
      {},
      { targets: "HIGH", marksToClose: "3", closingOrder: "IN_ORDER" },
      { targets: "HIGH", marks_to_close: 3, closing_order: "IN_ORDER" },
    ],
    [
      "SHOOT_OUT_V2",
      shootOutSetup as never,
      "SHOOT_OUT",
      {},
      { bull: true },
      { bull: true },
    ],
    [
      "SHOVE_HAPENNY_V2",
      shoveHapennySetup as never,
      "SHOVE_HAPENNY",
      {},
      { beds: "15", surplus: "LOST" },
      { beds: 15, surplus: "LOST" },
    ],
    [
      "WARFARE_V2",
      warfareSetup as never,
      "WARFARE",
      { soldiers: 10, player_army: "TOP" },
      { soldiers: 10, lives: "3", hits: "DOUBLE_TREBLE" },
      { soldiers: 10, lives: 3, hits: "DOUBLE_TREBLE", player_army: "TOP" },
    ],
    [
      "ENGLISH_CRICKET_V2",
      englishCricketSetup as never,
      "ENGLISH_CRICKET",
      { wickets: 10, run_threshold: 40 },
      { wickets: "5", runThreshold: "30", secondInnings: "STOPS_WHEN_WON" },
      { wickets: 5, run_threshold: 30, second_innings: "STOPS_WHEN_WON" },
    ],
    [
      "HARE_AND_HOUNDS_V2",
      hareAndHoundsSetup as never,
      "HARE_AND_HOUNDS",
      { hare_start: 20, hound_start: 5 },
      { hareStart: 20, houndStart: "9", moveOnWith: "DOUBLE" },
      { hare_start: 20, hound_start: 9, move_on_with: "DOUBLE" },
    ],
    [
      "GOLF_DARTS_V2",
      golfDartsSetup as never,
      "GOLF_DARTS",
      { holes: 9 },
      { holes: "18", innerSingle: "4" },
      { holes: 18, inner_single: 4 },
    ],
    [
      "DOLF_V2",
      dolfSetup as never,
      "DOLF",
      { holes: 20 },
      { holes: "BACK_NINE", bullBonus: false },
      { holes: "BACK_NINE", bull_bonus: false },
    ],
    [
      "FOOTBALL_DARTS_V2",
      footballDartsSetup as never,
      "FOOTBALL_DARTS",
      { goals_to_win: 10 },
      { goalsToWin: "3", offBoard: "LOSES_BALL" },
      { goals_to_win: 3, off_board: "LOSES_BALL" },
    ],
    [
      "TENNIS_DARTS_V2",
      tennisDartsSetup as never,
      "TENNIS_DARTS",
      { sets: 1 },
      { aces: false },
      { aces: false, sets: 1 },
    ],
    [
      "BOWLS_DARTS_V2",
      bowlsDartsSetup as never,
      "BOWLS_DARTS",
      { target: 21 },
      { target: "15", scoring: "THREE_AND_ONE" },
      { target: 15, scoring: "THREE_AND_ONE" },
    ],
    [
      "LAWN_DARTS_V2",
      lawnDartsSetup as never,
      "LAWN_DARTS",
      {},
      { playTo: "9" },
      { play_to: 9 },
    ],
    [
      "SNOOKER_DARTS_V2",
      snookerDartsSetup as never,
      "SNOOKER_DARTS",
      {},
      { reds: "6" },
      { reds: 6 },
    ],
  ])(
    "%s starts on its defaults and sends the chosen settings",
    async (key, setup, gameTypeKey, preset, chosen, wire) => {
      const defaults = await started(setup, gameTypeKey, preset);
      expect(defaults.key).toBe(key);
      expect(Object.keys(defaults.overrides ?? {})).toEqual(Object.keys(wire));
      vi.clearAllMocks();
      const call = await started(setup, gameTypeKey, preset, chosen);
      expect(call.overrides).toEqual(wire);
    },
  );

  it("prices every Golf single at 3 strokes without the board", async () => {
    const { overrides } = await started(
      golfDartsSetup as never,
      "GOLF_DARTS",
      { holes: 9 },
      { holes: "9", innerSingle: "4" },
      { captureModeKey: "RECREATIONAL", inputModeKey: "DETAILED_DARTS" },
    );
    expect(overrides).toEqual({ holes: 9, inner_single: 3 });
  });
});
