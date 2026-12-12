import { describe, it, expect } from "vitest";
import {
  applyEliminationDart,
  ELIMINATION_VISIT_SPEC,
  countVisitOnClose,
  foldElimination,
  foldEliminationRace,
} from "@modules/game/elimination-kernel.module";
import type { EliminationRules } from "@modules/interfaces";
import type { ClosedVisit, DartObservation, TurnFact } from "@modules/types";
import { killerHit } from "@modules/game/elimination-policies";
import type { KillerExt } from "@modules/types";
import type { SeatFact } from "@lib/types";
import {
  FollowTheLeaderEngine,
  foldFollowTheLeaderState,
} from "@modules/game/follow-the-leader.engine.module";
import type { FollowTheLeaderAction } from "@modules/types";
import type { FollowTheLeaderSnapshot, Seated } from "@lib/types";

type Ext = Record<string, never>;

const baseRules = {
  startingLives: 2,
  initExt: (): Ext => ({}),
  onDart: (
    _thrower: unknown,
    seats: readonly { participantRef: string }[],
    dart: DartObservation,
  ) =>
    dart.hitZoneKey === "DOUBLE" && dart.hitTargetNumber !== null
      ? [
          {
            participantRef: seats[dart.hitTargetNumber - 1].participantRef,
            livesDelta: -1,
          },
        ]
      : [],
};
const rules: EliminationRules<Ext> = baseRules;

const seat = (n: number): SeatFact => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "ABCD"[n - 1],
  participantTypeKey: "PLAYER",
});
const seats2 = [seat(1), seat(2)];
const seats3 = [seat(1), seat(2), seat(3)];
const seats4 = [seat(1), seat(2), seat(3), seat(4)];

const d = (n: number): DartObservation => ({
  hitTargetNumber: n,
  hitZoneKey: "DOUBLE",
  locationX: null,
  locationY: null,
});
const miss: DartObservation = {
  hitTargetNumber: null,
  hitZoneKey: "MISS",
  locationX: null,
  locationY: null,
};

let seq = 0;
function turn(
  ref: string,
  darts: DartObservation[],
  closed: boolean,
  kept?: boolean,
): TurnFact {
  seq += 1;
  return {
    clientKey: `t${seq}`,
    stageClientKey: "s1",
    participantRef: ref,
    sequence: seq,
    completedAt: closed ? "2026-10-27T00:00:00.000Z" : null,
    totalScore: 0,
    ...(kept === undefined ? {} : { kept }),
    darts: darts.map((dart, i) => ({
      ...dart,
      sequence: i + 1,
      intendedTargetNumber: null,
      intendedZoneKey: null,
      score: 0,
    })),
  };
}

describe("elimination kernel", () => {
  it("starts every seat at startingLives, seat 0 active", () => {
    const m = foldElimination([], seats3, rules);
    expect(m.seats.map((s) => s.lives)).toEqual([2, 2, 2]);
    expect(m.activeParticipantRef).toBe("p1");
    expect(m.status).toBe("IN_PROGRESS");
  });

  it("an open visit keeps its thrower", () => {
    expect(
      foldElimination([turn("p1", [miss], false)], seats3, rules)
        .activeParticipantRef,
    ).toBe("p1");
  });

  it("a closed visit passes to the next seat", () => {
    expect(
      foldElimination([turn("p1", [miss, miss, miss], true)], seats3, rules)
        .activeParticipantRef,
    ).toBe("p2");
  });

  it("lives clamp at zero and a seat at zero is out, in order", () => {
    const m = foldElimination(
      [turn("p1", [d(2), d(2), d(2)], true)],
      seats3,
      rules,
    );
    expect(m.seats[1]).toMatchObject({ lives: 0, out: true });
    expect(m.outOrder).toEqual(["p2"]);
  });

  it("the rota skips an out seat (3 seats)", () => {
    const m = foldElimination(
      [turn("p1", [d(2), d(2), miss], true)],
      seats3,
      rules,
    );
    expect(m.activeParticipantRef).toBe("p3");
  });

  it("the rota wraps past out seats (4 seats)", () => {
    const m = foldElimination(
      [
        turn("p1", [d(2), d(2), d(4)], true),
        turn("p3", [d(4), miss, miss], true),
      ],
      seats4,
      rules,
    );
    expect(m.outOrder).toEqual(["p2", "p4"]);
    expect(m.activeParticipantRef).toBe("p1");
  });

  it("a change to an out seat is ignored", () => {
    const m = foldElimination(
      [
        turn("p1", [d(2), d(2), miss], true),
        turn("p3", [d(2), miss, miss], true),
      ],
      seats3,
      rules,
    );
    expect(m.seats[1].lives).toBe(0);
    expect(m.outOrder).toEqual(["p2"]);
  });

  it("last seat standing completes the match", () => {
    const m = foldElimination([turn("p1", [d(2), d(2)], true)], seats2, rules);
    expect(m).toMatchObject({ status: "COMPLETE", winningSideKey: "A" });
  });

  it("applyEliminationDart applies the policy's changes to a seat list", () => {
    const after = applyEliminationDart(
      foldElimination([], seats2, rules).seats,
      "p1",
      d(2),
      rules,
    );
    expect(after[1].lives).toBe(1);
  });
});

type Shared = { closes: number };

const hookRules = (
  override?: EliminationRules<Ext, Shared>["activeOverride"],
  seen: ClosedVisit[] = [],
): EliminationRules<Ext, Shared> => ({
  ...baseRules,
  initShared: () => ({ closes: 0 }),
  onVisitClose: (visit, seatList, shared) => {
    seen.push(visit);
    const target = seatList.find((s) => s.participantRef === "p2");
    const strike = visit.kept && visit.participantRef === "p1";
    return {
      changes:
        strike && target ? [{ participantRef: "p2", livesDelta: -2 }] : [],
      shared: { closes: shared.closes + 1 },
    };
  },
  activeOverride: override,
});

describe("elimination kernel visit-close hook", () => {
  it("runs once per closed turn, never for the open turn", () => {
    const seen: ClosedVisit[] = [];
    foldElimination(
      [
        turn("p1", [miss, d(2)], true, true),
        turn("p2", [miss], true, false),
        turn("p3", [miss], false),
      ],
      seats3,
      hookRules(undefined, seen),
    );
    expect(seen).toHaveLength(2);
    expect(seen[0]).toMatchObject({ participantRef: "p1", kept: true });
    expect(seen[0].darts).toHaveLength(2);
    expect(seen[1]).toMatchObject({ participantRef: "p2", kept: false });
  });

  it("kept defaults to false when the turn has none", () => {
    const seen: ClosedVisit[] = [];
    foldElimination(
      [turn("p1", [miss], true)],
      seats3,
      hookRules(undefined, seen),
    );
    expect(seen[0].kept).toBe(false);
  });

  it("applies changes through clamp and out rules, then decides the winner", () => {
    const m = foldElimination(
      [turn("p1", [miss], true, true)],
      seats2,
      hookRules(),
    );
    expect(m.seats[1]).toMatchObject({ lives: 0, out: true });
    expect(m.outOrder).toEqual(["p2"]);
    expect(m).toMatchObject({ status: "COMPLETE", winningSideKey: "A" });
  });

  it("threads shared turn to turn and returns it", () => {
    const m = foldElimination(
      [
        turn("p2", [miss], true, false),
        turn("p3", [miss], true, false),
        turn("p1", [miss], false),
      ],
      seats3,
      hookRules(),
    );
    expect(m.shared).toEqual({ closes: 2 });
  });

  it("shared is undefined with no hooks", () => {
    expect(foldElimination([], seats2, rules).shared).toBeUndefined();
  });

  it("activeOverride beats the rota after a closed turn", () => {
    const m = foldElimination(
      [turn("p1", [miss], true, false)],
      seats3,
      hookRules(() => "p3"),
    );
    expect(m.activeParticipantRef).toBe("p3");
  });

  it("a null override falls back to the rota", () => {
    const m = foldElimination(
      [turn("p1", [miss], true, false)],
      seats3,
      hookRules(() => null),
    );
    expect(m.activeParticipantRef).toBe("p2");
  });

  it("an open turn beats the override", () => {
    const m = foldElimination(
      [turn("p1", [miss], false)],
      seats3,
      hookRules(() => "p3"),
    );
    expect(m.activeParticipantRef).toBe("p1");
  });

  it("the override sees the folded seats and shared", () => {
    const m = foldElimination(
      [turn("p1", [miss], true, false)],
      seats3,
      hookRules((_seats, shared) => (shared.closes === 1 ? "p3" : null)),
    );
    expect(m.activeParticipantRef).toBe("p3");
  });
});

const KILLER_EXPECTED = {
  seats: [
    {
      participantRef: "p1",
      sideKey: "A",
      lives: 3,
      out: false,
      ext: {
        number: 5,
        killer: true,
        livesTaken: 3,
        dartsToKiller: 1,
        dartsThrown: 4,
      },
    },
    {
      participantRef: "p2",
      sideKey: "B",
      lives: 0,
      out: true,
      ext: {
        number: 12,
        killer: false,
        livesTaken: 0,
        dartsToKiller: null,
        dartsThrown: 3,
      },
    },
  ],
  outOrder: ["p2"],
  status: "COMPLETE",
  winningSideKey: "A",
  activeParticipantRef: "p1",
};

describe("elimination kernel Killer regression", () => {
  const killerRules: EliminationRules<KillerExt> = {
    startingLives: 3,
    initExt: (_seat, index) => ({
      number: [5, 12][index],
      killer: false,
      livesTaken: 0,
      dartsToKiller: null,
      dartsThrown: 0,
    }),
    onDart: killerHit,
  };
  const log = () => [
    turn("p1", [d(5), d(12), d(12)], true),
    turn("p2", [miss, miss, miss], true),
    turn("p1", [d(12)], false),
  ];

  it("folds a Killer log to its pre-change result", () => {
    const { shared, ...match } = foldElimination(log(), seats2, killerRules);
    expect(shared).toBeUndefined();
    expect(match).toStrictEqual(KILLER_EXPECTED);
  });
});

type DartShared = { darts: number; atClose: number | null };

const dartRules = (
  seen: number[] = [],
  decided?: EliminationRules<Ext, DartShared>["decidedWinner"],
): EliminationRules<Ext, DartShared> => ({
  ...baseRules,
  initShared: () => ({ darts: 0, atClose: null }),
  reduceDart: (_thrower, seatList, shared, dart) => {
    seen.push(shared.darts);
    const hit = dart.hitZoneKey === "DOUBLE" && dart.hitTargetNumber !== null;
    return {
      changes: hit
        ? [
            {
              participantRef:
                seatList[dart.hitTargetNumber! - 1].participantRef,
              livesDelta: -1,
            },
          ]
        : [],
      shared: { ...shared, darts: shared.darts + 1 },
    };
  },
  onVisitClose: (_visit, _seatList, shared) => ({
    changes: [],
    shared: { ...shared, atClose: shared.darts },
  }),
  decidedWinner: decided,
});

describe("elimination kernel per-dart hook", () => {
  it("runs for every dart of every turn, the open one included, threading shared", () => {
    const seen: number[] = [];
    const m = foldElimination(
      [turn("p1", [d(2), miss], true), turn("p2", [miss], false)],
      seats3,
      dartRules(seen),
    );
    expect(seen).toEqual([0, 1, 2]);
    expect(m.shared.darts).toBe(3);
  });

  it("hands the per-dart shared on to onVisitClose", () => {
    const m = foldElimination(
      [turn("p1", [miss, miss, miss], true), turn("p2", [miss], false)],
      seats3,
      dartRules(),
    );
    expect(m.shared).toEqual({ darts: 4, atClose: 3 });
  });

  it("applies its changes through clamp, out rules and out order", () => {
    const m = foldElimination(
      [turn("p1", [d(2), d(2), d(2)], true)],
      seats3,
      dartRules(),
    );
    expect(m.seats[1]).toMatchObject({ lives: 0, out: true });
    expect(m.outOrder).toEqual(["p2"]);
  });

  it("is used in place of onDart when both are present", () => {
    const m = foldElimination([turn("p1", [d(2)], true)], seats3, {
      ...dartRules(),
      onDart: () => [{ participantRef: "p3", livesDelta: -1 }],
    });
    expect(m.seats.map((s) => s.lives)).toEqual([2, 1, 2]);
  });
});

describe("elimination kernel decided winner", () => {
  it("a decided side wins with every seat still in", () => {
    const m = foldElimination(
      [turn("p1", [miss], true)],
      seats3,
      dartRules([], () => "C"),
    );
    expect(m.seats.every((s) => !s.out)).toBe(true);
    expect(m).toMatchObject({ status: "COMPLETE", winningSideKey: "C" });
  });

  it("null falls back to last seat standing", () => {
    const open = foldElimination(
      [],
      seats3,
      dartRules([], () => null),
    );
    expect(open).toMatchObject({ status: "IN_PROGRESS", winningSideKey: null });
    const last = foldElimination(
      [turn("p1", [d(2), d(2)], true)],
      seats2,
      dartRules([], () => null),
    );
    expect(last).toMatchObject({ status: "COMPLETE", winningSideKey: "A" });
  });

  it("sees the folded seats and shared", () => {
    const m = foldElimination(
      [turn("p1", [miss, miss], true)],
      seats2,
      dartRules([], (_seats, shared) => (shared.darts === 2 ? "B" : null)),
    );
    expect(m.winningSideKey).toBe("B");
  });
});

describe("elimination kernel Follow the Leader regression", () => {
  const config: Seated<FollowTheLeaderSnapshot> = {
    lives: 3,
    seats: [
      { ...seat(1), displayName: "Levi" },
      { ...seat(2), displayName: "Guest", participantTypeKey: "GUEST" },
      { ...seat(3), displayName: "Third", participantTypeKey: "GUEST" },
    ],
  };
  const hit = (n: number, zone: DartObservation["hitZoneKey"]) => ({
    ...miss,
    hitTargetNumber: n,
    hitZoneKey: zone,
  });
  const STOP: FollowTheLeaderAction = { kind: "STOP" };
  const KEEP: FollowTheLeaderAction = { kind: "KEEP" };
  const cycle = [d(20), miss, miss, miss, miss, miss, miss];
  const inputs = [
    hit(18, "TREBLE"),
    hit(18, "TREBLE"),
    STOP,
    hit(5, "OUTER_SINGLE"),
    miss,
    miss,
    hit(1, "OUTER_SINGLE"),
    hit(2, "OUTER_SINGLE"),
    miss,
    KEEP,
    d(20),
    d(20),
    STOP,
    ...cycle,
    ...cycle,
    ...cycle,
    ...cycle,
  ];

  const foldAfter = (count: number) => {
    const engine = new FollowTheLeaderEngine(config);
    for (const input of inputs.slice(0, count)) {
      try {
        engine.record(input);
      } catch {
        continue;
      }
    }
    return foldFollowTheLeaderState(engine.facts(), config);
  };

  const live = (ref: string, sideKey: string, lives: number) => ({
    participantRef: ref,
    sideKey,
    lives,
    out: false,
  });
  const outSeat = (ref: string, sideKey: string) => ({
    participantRef: ref,
    sideKey,
    lives: 0,
    out: true,
  });
  const base = {
    matched: false,
    canStop: false,
    leaderRef: "p1",
    phase: "LEAD",
    activeParticipantRef: "p1",
  };

  it("folds a multi-visit log to its pre-change results", () => {
    expect(foldAfter(6)).toStrictEqual({
      ...base,
      status: "IN_PROGRESS",
      winningSideKey: null,
      outOrder: [],
      seats: [live("p1", "A", 3), live("p2", "B", 3), live("p3", "C", 2)],
      target: { number: 18, ring: "TREBLE" },
      keepAllowed: false,
    });
    expect(foldAfter(15)).toStrictEqual({
      ...base,
      status: "IN_PROGRESS",
      winningSideKey: null,
      outOrder: [],
      seats: [live("p1", "A", 3), live("p2", "B", 2), live("p3", "C", 1)],
      target: { number: 1, ring: "SINGLE" },
      keepAllowed: true,
    });
    expect(foldAfter(31)).toStrictEqual({
      ...base,
      status: "COMPLETE",
      winningSideKey: "A",
      outOrder: ["p3", "p2"],
      seats: [live("p1", "A", 3), outSeat("p2", "B"), outSeat("p3", "C")],
      target: { number: 20, ring: "DOUBLE" },
      keepAllowed: false,
    });
  });
});

describe("elimination kernel decided winner latched in ext", () => {
  type Latch = { target: number };
  type Frozen = EliminationRules<Latch, undefined>;
  const latchRules: Frozen = {
    startingLives: 2,
    initExt: () => ({ target: 0 }),
    onDart: () => [],
    reduceDart: (thrower, _seats, shared, dart) => ({
      changes:
        thrower.ext.target === 21 || dart.hitTargetNumber === null
          ? []
          : [
              {
                participantRef: thrower.participantRef,
                ext: { target: dart.hitTargetNumber },
              },
            ],
      shared,
    }),
    decidedWinner: (seatList) =>
      seatList.find((s) => s.ext.target === 21)?.sideKey ?? null,
  };

  it("a decisive dart followed by more darts still completes with its winner", () => {
    const m = foldElimination(
      [turn("p1", [d(21), miss, d(3)], true), turn("p2", [d(4), d(5)], false)],
      seats3,
      latchRules,
    );
    expect(m.seats[0].ext.target).toBe(21);
    expect(m).toMatchObject({ status: "COMPLETE", winningSideKey: "A" });
  });
});

describe("ELIMINATION_VISIT_SPEC", () => {
  const open = ELIMINATION_VISIT_SPEC.isVisitOpen;
  const turn = (darts: number, completedAt: string | null = null) => ({
    completedAt,
    darts: Array.from({ length: darts }),
  });
  const live = { status: "IN_PROGRESS" as const };

  it("stays open below the dart limit while the match runs", () => {
    expect(open(turn(2), live)).toBe(true);
    expect(open(turn(3), live)).toBe(false);
    expect(open(turn(1, "now"), live)).toBe(false);
    expect(open(turn(1), { status: "COMPLETE" })).toBe(false);
  });

  it("refuses darts once the match is over, and stores no intent", () => {
    expect(ELIMINATION_VISIT_SPEC.refusal(live)).toBeNull();
    expect(
      ELIMINATION_VISIT_SPEC.refusal({ status: "COMPLETE" }),
    ).not.toBeNull();
    expect(ELIMINATION_VISIT_SPEC.stageOwnership).toBe("SHARED");
  });
});

describe("foldEliminationRace", () => {
  type RaceExt = { hits: number; visits: number };
  const raceRules: EliminationRules<RaceExt> = {
    startingLives: 1,
    initExt: () => ({ hits: 0, visits: 0 }),
    onDart: (thrower, _seats, dart) =>
      dart.hitZoneKey === "DOUBLE"
        ? [
            {
              participantRef: thrower.participantRef,
              ext: { ...thrower.ext, hits: thrower.ext.hits + 1 },
            },
          ]
        : [],
    onVisitClose: countVisitOnClose((ext) => ({ ...ext, hits: ext.hits * 10 })),
    decidedWinner: (seats) =>
      seats.find((s) => s.ext.hits >= 20)?.sideKey ?? null,
  };

  it("projects each seat's ext plus `extra`, counting visits after `then`", () => {
    const state = foldEliminationRace(
      [turn("p1", [d(1), d(1), miss], true)],
      seats2,
      raceRules,
      (ext) => ({ double: ext.hits * 2 }),
    );
    expect(state.seats[0]).toEqual({
      participantRef: "p1",
      sideKey: "A",
      hits: 20,
      visits: 1,
      double: 40,
    });
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.activeParticipantRef).toBe("p1");
  });

  it("keeps the kernel's active seat while undecided; the default `then` changes nothing else", () => {
    const counted = foldEliminationRace(
      [turn("p1", [miss, miss, miss], true)],
      seats2,
      { ...raceRules, onVisitClose: countVisitOnClose() },
      () => ({}),
    );
    expect(counted.status).toBe("IN_PROGRESS");
    expect(counted.activeParticipantRef).toBe("p2");
    expect(counted.seats[0]).toMatchObject({ hits: 0, visits: 1 });
  });
});
