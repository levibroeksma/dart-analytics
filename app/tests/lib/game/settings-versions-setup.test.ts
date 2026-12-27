import { beforeEach, describe, expect, it, vi } from "vitest";
import { followTheLeaderSetup } from "@lib/game/follow-the-leader-setup.data";
import { highAndLowSetup } from "@lib/game/high-and-low-setup.data";
import { knockoutSetup } from "@lib/game/knockout-setup.data";
import { oversSetup } from "@lib/game/overs-setup.data";
import { steeplechaseSetup } from "@lib/game/steeplechase-setup.data";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

type Factory = () => { settings: object; start(): Promise<void> };

/** Starts a setup with two guests seated and the form's `settings`; returns the create call. */
async function started(
  setup: Factory,
  gameTypeKey: string,
  configuration: object,
  settings?: object,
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
      settings: { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" },
    },
  };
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
});
