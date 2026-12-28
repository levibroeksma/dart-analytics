import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@db/client", () => ({ getDb: vi.fn(() => ({})) }));
vi.mock("@repositories/statistics.repository");

import * as repository from "@repositories/statistics.repository";
import { MAX_FOLD_DARTS, SECTIONS } from "@lib/stats/section-registry";
import { MAX_LANDING_DARTS } from "@lib/stats/constants";
import {
  foldBoundReason,
  landingBoundReason,
} from "@services/statistics/fold-bounds";
import {
  confusionFromSessions,
  heatmapServerHandler,
  looseDartsFromSessions,
  missDirectionFromSessions,
  targetAccuracyFromSessions,
} from "@services/statistics/section-aims";
import { dartScope, sectionScope } from "@services/statistics/section-context";
import {
  aimHandler,
  foldHandler,
  replayLoad,
  stepsHandler,
} from "@services/statistics/section-folds";
import {
  handler,
  loadIntentCells,
  loadVisitScoring,
} from "@services/statistics/section-loads";
import { sectionTarget } from "@services/statistics/section-target";
import {
  decodeSessionCursor,
  listStatuses,
  pageSessions,
  queryScope,
  resolveSectionRange,
} from "@services/statistics/shared";
import { X01_HANDLERS } from "@services/statistics/x01-section-handlers";
import type { SectionMeta } from "@lib/types";
import type { SectionContext } from "@services/types";

const DB = {} as never;
const CTX: SectionContext = {
  playerId: "player",
  gameTypeKey: "SHANGHAI",
  from: "2026-01-01T00:00:00.000Z",
  to: "2026-02-01T00:00:00.000Z",
  bucket: "week",
  tz: "Europe/Amsterdam",
  statuses: ["COMPLETED"],
  context: "all",
  target: null,
  inferredAim: null,
} as SectionContext;
const SHAPE = { from: CTX.from, to: CTX.to, now: new Date(0), target: null };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(repository.findDartFoldRows).mockResolvedValue([]);
  vi.mocked(repository.findX01FoldRows).mockResolvedValue([]);
  vi.mocked(repository.findSetSequences).mockResolvedValue(new Map());
  vi.mocked(repository.findReplayFoldRows).mockResolvedValue([]);
});

describe("bounds", () => {
  const holding = (darts: number) =>
    vi.mocked(repository.findScopeDartCount).mockResolvedValue(darts);

  it("cap a server fold, and never count for a SQL section", async () => {
    holding(MAX_FOLD_DARTS);
    expect(await foldBoundReason(DB, "server", CTX)).toBeNull();
    holding(MAX_FOLD_DARTS + 1);
    expect(await foldBoundReason(DB, "server", CTX)).toContain("shorter range");

    vi.mocked(repository.findScopeDartCount).mockClear();
    expect(await foldBoundReason(DB, "sql", CTX)).toBeNull();
    expect(repository.findScopeDartCount).not.toHaveBeenCalled();
  });

  it("cap the loose darts read alone", async () => {
    holding(MAX_LANDING_DARTS + 1);
    expect(await landingBoundReason(DB, "loose-darts", "sql", CTX)).toContain(
      "shorter range",
    );
    expect(await landingBoundReason(DB, "heatmap", "sql", CTX)).toBeNull();
  });
});

describe("scopes and loads", () => {
  it("keep a routine step's scope on both readers", () => {
    const routineStep = { routineKey: "r1", stepKey: "1-a" } as never;
    const ctx = { ...CTX, routineStep };
    expect(dartScope(ctx).routineStep).toBe(routineStep);
    expect(sectionScope(ctx).routineStep).toBe(routineStep);
  });

  it("pass the bucket and time zone to the reader", async () => {
    const bucketed = { bucket: "week", tz: "Europe/Amsterdam" };
    await loadIntentCells(DB, CTX);
    await loadVisitScoring(DB, CTX);
    expect(
      vi.mocked(repository.findIntentCells).mock.calls[0][1],
    ).toMatchObject(bucketed);
    expect(
      vi.mocked(repository.findVisitScoring).mock.calls[0][1],
    ).toMatchObject(bucketed);
  });
});

describe("handlers", () => {
  it("wrap a plain reader's rows", async () => {
    const plain = handler(
      async () => [1, 2],
      (rows) => rows as never,
    );
    expect(await plain.load(DB, CTX)).toEqual({ rows: [1, 2] });
    expect(plain.shape([3], SHAPE)).toEqual([3]);
  });

  it.each([
    ["steps", stepsHandler(() => [])],
    ["checkout", foldHandler(() => [])],
    ["aim", aimHandler(() => [])],
    ["heatmap", heatmapServerHandler],
  ])("count what a %s fold skipped", async (_name, folding) => {
    expect(await folding.load(DB, CTX)).toEqual({
      rows: [],
      skippedSessions: 0,
    });
  });

  it("add a replay's own skips to the grouping's", async () => {
    const load = replayLoad(["CRICKET"], () => ({
      sessions: [],
      skippedSessions: 2,
    }));
    expect(await load(DB, CTX)).toEqual({ rows: [], skippedSessions: 2 });
  });

  it("shape a scope without sessions into no buckets", () => {
    for (const shape of [
      confusionFromSessions,
      looseDartsFromSessions,
      missDirectionFromSessions,
      targetAccuracyFromSessions,
    ])
      expect(shape([], SHAPE)).toEqual([]);
  });

  it("serve every 501 fold at the server only", () => {
    expect(
      Object.entries(X01_HANDLERS).filter(
        ([, sites]) => Object.keys(sites).join() !== "server",
      ),
    ).toEqual([]);
  });
});

describe("sectionTarget", () => {
  const targeted = Object.values(SECTIONS).find((meta) =>
    meta.params.includes("target"),
  ) as SectionMeta;

  it("asks for nothing when no target was sent", () => {
    expect(sectionTarget(targeted, "SHANGHAI", undefined)).toEqual({
      target: null,
      inferredAim: null,
    });
  });

  it("takes the key its game can aim at, and refuses any other", () => {
    expect(sectionTarget(targeted, "SHANGHAI", "NUMBER:7")).toMatchObject({
      target: { number: 7, zone: "NUMBER" },
    });
    expect(sectionTarget(targeted, "SHANGHAI", "DOUBLE:7")).toHaveProperty(
      "error",
    );
    expect(sectionTarget(targeted, "501", "TREBLE:20")).toMatchObject({
      inferredAim: "TREBLE:20",
    });
    expect(
      sectionTarget({ ...targeted, params: [] }, "SHANGHAI", "NUMBER:7"),
    ).toHaveProperty("error");
  });
});

describe("shared", () => {
  const session = (sessionId: string) => ({
    completedAt: "2026-01-05T10:00:00.000Z",
    sessionId,
  });

  it("list both outcomes unless one is asked for", () => {
    expect(listStatuses(undefined)).toEqual(["COMPLETED", "ABANDONED"]);
    expect(listStatuses("abandoned")).toEqual(["ABANDONED"]);
  });

  it("page to a cursor that reads back as the last row", () => {
    const id = "01900000-0000-7000-8000-000000000001";
    const { items, nextCursor } = pageSessions([session(id), session("b")], 1);
    expect(items).toHaveLength(1);
    expect(decodeSessionCursor(nextCursor!)).toEqual({
      ok: true,
      data: session(id),
    });
    expect(pageSessions([session(id)], 1).nextCursor).toBeNull();
    expect(decodeSessionCursor("?").ok).toBe(false);
  });

  it("floor the range to its bucket, on a section that has buckets", () => {
    const query = { from: "2026-01-07T12:00:00.000Z", tz: "UTC" };
    const meta = { bucketable: true, includesAbandoned: true };
    expect(
      resolveSectionRange(meta, { ...query, bucket: "week" }),
    ).toMatchObject({ from: "2026-01-05T00:00:00.000Z" });
    expect(
      resolveSectionRange(meta, { ...query, bucket: "none" }),
    ).toMatchObject({ from: query.from });
    expect(
      resolveSectionRange(
        { ...meta, bucketable: false },
        { ...query, bucket: "week" },
      ),
    ).toHaveProperty("error");
  });

  it("force a routine step's own context", () => {
    const query = { to: CTX.to, bucket: "none", tz: "UTC", context: "all" };
    expect(queryScope(query as never, undefined)).toMatchObject({
      context: "all",
      tz: undefined,
    });
    expect(queryScope(query as never, {} as never).context).toBe("routine");
  });
});
