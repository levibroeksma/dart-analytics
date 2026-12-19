import { describe, it, expect } from "vitest";
import {
  TENNIS_DARTS_MAX_GUESTS,
  TENNIS_DARTS_MIN_GUESTS,
  tennisDartsSeatResult,
  tennisDartsStandings,
} from "@lib/game/tennis-darts-seats";

const row = (participantRef: string, won: boolean, sets: number) => ({
  participantRef,
  sideKey: participantRef,
  won,
  sets,
  setGames: [4],
  gamesWon: 4,
  pointsWon: 20,
  aces: 1,
});

describe("Tennis Darts seats", () => {
  it("seats exactly one guest", () => {
    expect([TENNIS_DARTS_MIN_GUESTS, TENNIS_DARTS_MAX_GUESTS]).toEqual([1, 1]);
  });

  it("stores a seat's match result: won, sets, each set's games, games, points and aces", () => {
    const setGames = [4, 3];
    const result = tennisDartsSeatResult({
      participantRef: "p1",
      sideKey: "A",
      won: true,
      sets: 2,
      games: 0,
      points: 0,
      setGames,
      gamesWon: 7,
      pointsWon: 41,
      aces: 3,
      servePointsWon: 25,
      returnPointsWon: 16,
      darts: 120,
      visitTotal: null,
    });
    expect(result).toEqual({
      participantRef: "p1",
      sideKey: "A",
      won: true,
      sets: 2,
      setGames: [4, 3],
      gamesWon: 7,
      pointsWon: 41,
      aces: 3,
    });
    expect(result.setGames).not.toBe(setGames);
    expect(result).not.toHaveProperty("visitTotal");
  });

  it("puts the match winner first", () => {
    const standings = tennisDartsStandings(
      [row("p1", false, 1), row("p2", true, 2)],
      ["Ann", "Ben"],
    );
    expect(
      standings.map((each) => [each.place, each.name, each.winner]),
    ).toEqual([
      ["1st", "Ben", true],
      ["2nd", "Ann", false],
    ]);
  });
});
