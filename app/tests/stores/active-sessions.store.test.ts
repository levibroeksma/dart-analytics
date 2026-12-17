import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchActiveSessions = vi.fn();
const completeSession = vi.fn();

vi.mock("@client/api/sessions", () => ({
  fetchActiveSessions: () => fetchActiveSessions(),
  completeSession: (id: string, status: string) => completeSession(id, status),
}));

const { activeSessionsStore } = await import("@stores/active-sessions.store");

const session = { sessionId: "s1", rulesetVersionKey: "501_V2" };

beforeEach(() => {
  fetchActiveSessions.mockReset();
  completeSession.mockReset();
});

describe("activeSessionsStore", () => {
  it("starts empty and unloaded, without fetching", () => {
    const store = activeSessionsStore();

    expect(store.sessions).toEqual([]);
    expect(store.loaded).toBe(false);
    expect(store.failed).toBe(false);
    expect(fetchActiveSessions).not.toHaveBeenCalled();
  });

  it("loads the player's active sessions", async () => {
    fetchActiveSessions.mockResolvedValue([session]);
    const store = activeSessionsStore();

    await store.load();

    expect(store.sessions).toEqual([session]);
    expect(store.loaded).toBe(true);
    expect(store.failed).toBe(false);
  });

  it("fetches once for every caller, concurrent or later", async () => {
    fetchActiveSessions.mockResolvedValue([session]);
    const store = activeSessionsStore();

    await Promise.all([store.load(), store.load()]);
    await store.load();

    expect(fetchActiveSessions).toHaveBeenCalledTimes(1);
  });

  it("marks a failed fetch failed and loaded, with no sessions", async () => {
    fetchActiveSessions.mockRejectedValue(new Error("offline"));
    const store = activeSessionsStore();

    await store.load();

    expect(store.sessions).toEqual([]);
    expect(store.loaded).toBe(true);
    expect(store.failed).toBe(true);
  });
});

describe("activeSessionsStore sync", () => {
  it("begins the sync when the fetch starts and finishes it once with the listed ids", async () => {
    fetchActiveSessions.mockResolvedValue([session, { sessionId: "s2" }]);
    const finish = vi.fn();
    const begin = vi.fn(() => finish);
    const store = activeSessionsStore(begin);

    await Promise.all([store.load(), store.load()]);

    expect(begin).toHaveBeenCalledTimes(1);
    expect(finish).toHaveBeenCalledTimes(1);
    expect(finish).toHaveBeenCalledWith(["s1", "s2"]);
  });

  it("never finishes the sync when the fetch fails", async () => {
    fetchActiveSessions.mockRejectedValue(new Error("offline"));
    const finish = vi.fn();
    const store = activeSessionsStore(() => finish);

    await store.load();

    expect(finish).not.toHaveBeenCalled();
  });
});

describe("activeSessionsStore empty-session clean-up", () => {
  const live = {
    sessionId: "live",
    isRoutineStep: false,
    startedAt: "2026-01-01T00:00:00.000Z",
  };
  const stale = {
    sessionId: "stale",
    isRoutineStep: false,
    startedAt: "2026-01-01T00:00:00.000Z",
  };

  function device() {
    const turns = (count: number) =>
      Array.from({ length: count }, () => ({}) as never);
    const records = {
      live: { sessionId: "live", turns: turns(3) },
      stale: { sessionId: "stale", turns: turns(0) },
    } as never;
    return { records: vi.fn(() => records), drop: vi.fn() };
  }

  it("abandons an empty session older than 12 hours and leaves it out", async () => {
    fetchActiveSessions.mockResolvedValue([live, stale]);
    completeSession.mockResolvedValue({});
    const local = device();
    const store = activeSessionsStore(undefined, local);

    await store.load();

    expect(completeSession).toHaveBeenCalledTimes(1);
    expect(completeSession).toHaveBeenCalledWith("stale", "ABANDONED");
    expect(local.drop).toHaveBeenCalledWith("stale");
    expect(store.sessions).toEqual([live]);
  });

  it("keeps the session and its record when the abandon fails", async () => {
    fetchActiveSessions.mockResolvedValue([live, stale]);
    completeSession.mockRejectedValue(new Error("offline"));
    const local = device();
    const store = activeSessionsStore(undefined, local);

    await expect(store.load()).resolves.toBeUndefined();

    expect(local.drop).not.toHaveBeenCalled();
    expect(store.sessions).toEqual([live, stale]);
    expect(store.failed).toBe(false);
  });

  it("turns loaded true only after the clean-up settles", async () => {
    fetchActiveSessions.mockResolvedValue([stale]);
    let settle: (value: unknown) => void = () => {};
    completeSession.mockReturnValue(
      new Promise((resolve) => {
        settle = resolve;
      }),
    );
    const store = activeSessionsStore(undefined, device());

    const loading = store.load();
    await vi.waitFor(() => expect(completeSession).toHaveBeenCalled());
    expect(store.loaded).toBe(false);
    settle({});
    await loading;

    expect(store.loaded).toBe(true);
    expect(store.sessions).toEqual([]);
  });
});
