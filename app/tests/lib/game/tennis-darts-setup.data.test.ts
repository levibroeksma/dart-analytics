import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  tennisDartsSetup,
  tennisSetsOf,
} from "@lib/game/tennis-darts-setup.data";
import { acesSetup } from "@lib/game/aces-setup.data";
import type { TennisDartsSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-tennisDarts",
  gameTypeKey: "TENNIS_DARTS",
  name: "Tennis Darts",
  description: null,
  configuration: { sets: 1 },
  isSystemTemplate: true,
} as never;

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

describe.each([
  { setup: tennisDartsSetup, game: "TENNIS_DARTS", slug: "tennis-darts" },
  { setup: acesSetup, game: "ACES", slug: "aces" },
])("$game setup", ({ setup: gameSetup, game, slug }) => {
  let store: TennisDartsSetupContext["$store"];

  beforeEach(() => {
    vi.clearAllMocks();
    store = {
      game: {
        ...singleSlotRecords(),
        sessionId: null,
        reset: vi.fn(),
        startSession: vi.fn(),
      },
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    } as never;
    vi.stubGlobal("location", { href: "" });
  });

  function createSetup(guestCount: number): TennisDartsSetupContext {
    return {
      ...gameSetup(),
      $store: store,
      presets: [PRESET],
      guests: guests(guestCount),
    } as unknown as TennisDartsSetupContext;
  }

  it("starts once a guest is seated", () => {
    expect(createSetup(0).canStart()).toBe(false);
    expect(createSetup(1).canStart()).toBe(true);
  });

  it("starts on a one-set match and sends the chosen match length as sets", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [],
    } as never);
    const setup = createSetup(1);
    expect(setup.sets).toBe("1");
    setup.sets = "3";
    await setup.start();
    const call = vi.mocked(sessionsApi.createSession).mock
      .calls[0][0] as unknown as {
      rulesetVersionKey: string;
      config: { overrides?: unknown };
    };
    const tennis = game === "TENNIS_DARTS";
    expect(call.rulesetVersionKey).toBe(`${game}_${tennis ? "V2" : "V1"}`);
    expect(vi.mocked(location).href).toBe(`/games/${slug}/play`);
    expect(call.config.overrides).toEqual(
      tennis ? { aces: true, sets: 3 } : { sets: 3 },
    );
  });

  it("reads 1, 3 or 5 sets and falls back to one set", () => {
    expect(tennisSetsOf("5")).toBe(5);
    expect(tennisSetsOf("3")).toBe(3);
    expect(tennisSetsOf("7")).toBe(1);
    expect(tennisSetsOf("")).toBe(1);
  });
});
