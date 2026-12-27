import { describe, it, expect, vi, beforeEach } from "vitest";
import { indy500Setup } from "@lib/game/indy-500-setup.data";
import type { Indy500SetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-indy-500",
  gameTypeKey: "INDY_500",
  name: "Indy 500",
  description: null,
  configuration: { target: 500, pit_interval: 100 },
  isSystemTemplate: true,
} as any;

describe("indy500Setup", () => {
  let store: Indy500SetupContext["$store"];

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
    };
    vi.stubGlobal("location", { href: "" });
  });

  function createSetup(
    overrides: Partial<Indy500SetupContext> = {},
  ): Indy500SetupContext {
    return {
      ...indy500Setup(),
      $store: store,
      presets: [PRESET],
      ...overrides,
    } as Indy500SetupContext;
  }

  function withGuest(setup: Indy500SetupContext) {
    setup.newGuestName = "Friend";
    setup.addGuest();
  }

  function mockCreated(guestFirst: boolean) {
    const player = {
      ref: "p1",
      displayName: "Player",
      participantTypeKey: "PLAYER",
    };
    const guest = {
      ref: "p2",
      displayName: "Friend",
      participantTypeKey: "GUEST",
    };
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: guestFirst ? [guest, player] : [player, guest],
    } as any);
  }

  it("blocks start until a guest is seated", () => {
    const setup = createSetup();
    expect(setup.canStart()).toBe(false);
    withGuest(setup);
    expect(setup.canStart()).toBe(true);
  });

  it("does not create a session while blocked", async () => {
    const setup = createSetup();
    await setup.start();
    expect(sessionsApi.createSession).not.toHaveBeenCalled();
  });

  it("starts with two seats, player first", async () => {
    mockCreated(false);
    const setup = createSetup({ starterIndex: 0 });
    withGuest(setup);

    await setup.start();

    const call = vi.mocked(sessionsApi.createSession).mock.calls[0][0] as any;
    expect(call.rulesetVersionKey).toBe("INDY_500_V2");
    expect(call.config.overrides).toEqual({
      target: 500,
      pit_interval: 100,
      pit_stop: "BULL",
    });
    expect(call.participants.map((p: any) => p.participantTypeKey)).toEqual([
      "PLAYER",
      "GUEST",
    ]);
    expect(call.participants.map((p: any) => p.sideKey)).toEqual(["A", "B"]);
    const snapshot = vi.mocked(store.game.startSession).mock.calls[0][0] as any;
    expect(snapshot.configSnapshot.seats).toHaveLength(2);
    expect(globalThis.location.href).toBe("/games/indy-500/play");
  });

  it("reorders seats when the guest starts", async () => {
    mockCreated(true);
    const setup = createSetup({ starterIndex: 1 });
    withGuest(setup);

    await setup.start();

    const call = vi.mocked(sessionsApi.createSession).mock.calls[0][0] as any;
    expect(call.participants.map((p: any) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
    expect(call.participants.map((p: any) => p.sideKey)).toEqual(["A", "B"]);
  });

  it("sends the chosen settings, read back from the form's strings", async () => {
    mockCreated(false);
    const setup = createSetup({
      settings: { target: "250", pitStop: "20" } as never,
    });
    withGuest(setup);

    await setup.start();

    const call = vi.mocked(sessionsApi.createSession).mock.calls[0][0] as any;
    expect(call.config.overrides).toEqual({
      target: 250,
      pit_interval: 50,
      pit_stop: 20,
    });
  });
});
