import { describe, expect, it } from "vitest";
import {
  lastStandingReadouts,
  lastStandingSeatLabels,
  placedSeatResult,
  placeOrdinal,
  rankedStandings,
  scoredStandings,
  totalStandings,
} from "@lib/game/last-standing-play";

describe("placeOrdinal", () => {
  it("names the seat still in 1st and each place out as an ordinal", () => {
    expect(placeOrdinal(null)).toBe("1st");
    expect(placeOrdinal(2)).toBe("2nd");
    expect(placeOrdinal(3)).toBe("3rd");
    expect(placeOrdinal(4)).toBe("4th");
  });
});

describe("rankedStandings", () => {
  it("places rows in rank order, sharing a place only between equal seats still in", () => {
    const rows = [
      { status: "IN_PROGRESS", at: 3 },
      { status: "FINISHED", at: 9 },
      { status: "IN_PROGRESS", at: 3 },
      { status: "OUT", at: 3 },
    ];
    const standings = rankedStandings(
      rows,
      ["A", "B", "C", "D"],
      (named) => [...named].sort((a, b) => b.at - a.at),
      (a, b) => a.at === b.at,
    );
    expect(standings.map((row) => [row.name, row.place])).toEqual([
      ["B", "1st"],
      ["A", "2nd"],
      ["C", "2nd"],
      ["D", "4th"],
    ]);
  });
});

describe("scoredStandings", () => {
  it("ranks by the given score, sharing places and naming a clear leader", () => {
    const rows = [{ hand: 3 }, { hand: 9 }, { hand: 3 }];
    const standings = scoredStandings(rows, ["A", "B", "C"], (r) => r.hand);
    expect(standings.map((r) => [r.place, r.name, r.winner])).toEqual([
      ["1st", "B", true],
      ["2nd", "A", false],
      ["2nd", "C", false],
    ]);
    expect(scoredStandings([], [], () => 0)).toEqual([]);
  });
});

describe("totalStandings", () => {
  const row = (total: number) => ({ total });

  it("ranks by total, names in stored order, the clear leader the winner", () => {
    expect(totalStandings([row(10), row(30)], ["A", "B"])).toEqual([
      { total: 30, name: "B", place: "1st", winner: true },
      { total: 10, name: "A", place: "2nd", winner: false },
    ]);
  });

  it("shares a place on equal totals, and a shared first has no winner", () => {
    const places = totalStandings([row(5), row(9), row(9)], ["A", "B", "C"]);
    expect(places.map((r) => [r.place, r.winner])).toEqual([
      ["1st", false],
      ["1st", false],
      ["3rd", false],
    ]);
  });
});

describe("placedSeatResult", () => {
  it("stores place, visits, average and highest without the game's tally", () => {
    const seat = {
      participantRef: "p2",
      sideKey: "B",
      total: 150,
      visits: 3,
      highest: 80,
      out: true,
      outPlace: 2,
    };
    expect(placedSeatResult(seat)).toEqual({
      participantRef: "p2",
      sideKey: "B",
      place: "2nd",
      visits: 3,
      average: "50.0",
      highest: 80,
    });
  });
});

describe("lastStandingReadouts", () => {
  const row = (place: string) => ({
    participantRef: place,
    sideKey: place,
    place,
    visits: 1,
    average: "1.0",
    highest: 1,
  });
  const ctx = (
    state: unknown,
    seats = [row("3rd"), row("1st"), row("2nd")],
  ) => ({
    state: () => state as never,
    resultsSnapshot: { seats },
    $store: {
      game: {
        seats: [
          { displayName: "You" },
          { displayName: "Jo" },
          { displayName: "Sam" },
        ],
      },
    },
    playAgain: () => "again",
  });

  it("reads the round, seats left and the shared target", () => {
    const state = {
      round: 3,
      target: 60,
      seats: [{ out: false }, { out: true }, { out: false }],
    };
    expect(lastStandingReadouts.subtitle.call(ctx(state))).toBe(
      "Round 3 · 2 left",
    );
    expect(lastStandingReadouts.targetLabel.call(ctx(state))).toBe("60");
    expect(lastStandingReadouts.subtitle.call(ctx(null))).toBe("");
    expect(
      lastStandingReadouts.targetLabel.call(ctx({ ...state, target: null })),
    ).toBe("—");
  });

  it("lists the standings winner first with each seat's name", () => {
    const standings = lastStandingReadouts.standings.call(ctx(null));
    expect(standings.map((s) => [s.place, s.name, s.winner])).toEqual([
      ["1st", "Jo", true],
      ["2nd", "Sam", false],
      ["3rd", "You", false],
    ]);
  });

  it("plays again in the same seat order", () => {
    expect(lastStandingReadouts.requestPlayAgain.call(ctx(null))).toBe("again");
  });
});

describe("lastStandingSeatLabels", () => {
  const seat = (over: object) => ({
    participantRef: "p1",
    lastVisitTotal: null as number | null,
    out: false,
    dartsInVisit: 0,
    openTotal: 0,
    lives: 3,
    last: null as string | null,
    ...over,
  });
  type Seat = ReturnType<typeof seat>;
  type Ctx = {
    state(): { activeParticipantRef: string; seats: Seat[] } | null;
  };
  const labels = lastStandingSeatLabels<Ctx, Seat, "lives">(
    "lives",
    (s) => String(s.lives),
    (s) => s.last ?? "—",
  );
  const ctx = (s: Seat): Ctx => ({
    ...labels,
    state: () => ({ activeParticipantRef: "p1", seats: [s] }),
  });

  it("hands the tally its page, for a number the config sets", () => {
    type Page = Ctx & { most: number };
    const ofMost = lastStandingSeatLabels<Page, Seat, "lives">(
      "lives",
      (s, page) => `${s.lives}/${page.most}`,
      (s) => s.last ?? "—",
    );
    const page = { ...ctx(seat({ lives: 4 })), ...ofMost, most: 5 };
    expect(ofMost.livesLabel.call(page)).toBe("4/5");
  });

  it("reads the last visit, the tally, the judgement and the open visit", () => {
    const live = ctx(
      seat({
        lastVisitTotal: 60,
        last: "Beat",
        dartsInVisit: 1,
        openTotal: 20,
      }),
    );
    expect(labels.scoreLabel.call(live)).toBe("60");
    expect(labels.livesLabel.call(live)).toBe("3");
    expect(labels.lastLabel.call(live)).toBe("Beat");
    expect(labels.visitLabel.call(live)).toBe("20");
  });

  it("shows a dash before a visit and Out once the seat is out", () => {
    const fresh = ctx(seat({ out: true }));
    expect(labels.scoreLabel.call(fresh)).toBe("—");
    expect(labels.livesLabel.call(fresh)).toBe("Out");
    expect(labels.visitLabel.call(fresh)).toBe("—");
  });
});
