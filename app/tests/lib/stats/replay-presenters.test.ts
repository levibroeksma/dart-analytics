import type {
  Bobs27State,
  DartDeclarationKey,
  DartZoneKey,
} from "@modules/types";
import { zoneCentroid } from "@lib/game/board/board-geometry.module";
import { describe, expect, it } from "vitest";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import { foldReplay } from "@lib/stats/replay-fold";
import { REPLAY_PRESENTERS } from "@lib/stats/replay-presenters";
import { legsWonIn } from "@lib/stats/replay-presenters/x01";
import type { GameTypeKey, ReplayCell, ReplayFold } from "@lib/types";
import {
  BaseballEngine,
  initialBaseballState,
} from "@modules/game/baseball.engine.module";
import { AceEngine, aceTargetFor } from "@modules/game/ace.engine.module";
import { Bull500Engine } from "@modules/game/bull-500.engine.module";
import { FivesEngine } from "@modules/game/fives.engine.module";
import { GotchaEngine } from "@modules/game/gotcha.engine.module";
import { OversEngine } from "@modules/game/overs.engine.module";
import { KnockoutEngine } from "@modules/game/knockout.engine.module";
import { HighAndLowEngine } from "@modules/game/high-and-low.engine.module";
import { ShootOutEngine } from "@modules/game/shoot-out.engine.module";
import { ScramEngine } from "@modules/game/scram.engine.module";
import { SteeplechaseEngine } from "@modules/game/steeplechase.engine.module";
import { MulliganEngine } from "@modules/game/mulligan.engine.module";
import { BingoDartsEngine } from "@modules/game/bingo-darts.engine.module";
import { ShoveHapennyEngine } from "@modules/game/shove-hapenny.engine.module";
import { NoughtsAndCrossesEngine } from "@modules/game/noughts-and-crosses.engine.module";
import { BowlsDartsEngine } from "@modules/game/bowls-darts.engine.module";
import { LawnDartsEngine } from "@modules/game/lawn-darts.engine.module";
import { SnookerDartsEngine } from "@modules/game/snooker-darts.engine.module";
import { BattleshipDartsEngine } from "@modules/game/battleship-darts.engine.module";
import { NeighboursEngine } from "@modules/game/neighbours.engine.module";
import { TennisDartsEngine } from "@modules/game/tennis-darts.engine.module";
import { AcesEngine } from "@modules/game/aces.engine.module";
import { BlackjackDartsEngine } from "@modules/game/blackjack-darts.engine.module";
import { PokerDartsEngine } from "@modules/game/poker-darts.engine.module";
import { Indy500Engine } from "@modules/game/indy-500.engine.module";
import { CastleEngine } from "@modules/game/castle.engine.module";
import { EnglishCricketEngine } from "@modules/game/english-cricket.engine.module";
import { HareAndHoundsEngine } from "@modules/game/hare-and-hounds.engine.module";
import { FootballDartsEngine } from "@modules/game/football-darts.engine.module";
import { WarfareEngine } from "@modules/game/warfare.engine.module";
import { GoldHuntEngine } from "@modules/game/gold-hunt.engine.module";
import { GolfDartsEngine } from "@modules/game/golf-darts.engine.module";
import { BowlingDartsEngine } from "@modules/game/bowling-darts.engine.module";
import { DolfEngine } from "@modules/game/dolf.engine.module";
import { KillerEngine } from "@modules/game/killer.engine.module";
import {
  foldPrisonerState,
  PrisonerEngine,
} from "@modules/game/prisoner.engine.module";
import {
  foldFollowTheLeaderState,
  FollowTheLeaderEngine,
} from "@modules/game/follow-the-leader.engine.module";
import {
  CricketEngine,
  initialCricketState,
} from "@modules/game/cricket.engine.module";
import {
  initialTacticsState,
  TacticsEngine,
} from "@modules/game/tactics.engine.module";
import {
  initialMickeyMouseState,
  MickeyMouseEngine,
} from "@modules/game/mickey-mouse.engine.module";
import {
  PLAYER_ONE,
  PLAYER_TWO,
  playAroundTheClock,
  playBaseballDuel,
  playBaseballTimed,
  playNineLivesDuel,
  playBobs27,
  playDoubles,
  playDoublesChallenge,
  playDoublesTimed,
  playDoublesUnfinished,
  playFiveOhOne,
  playFiveOhOneDoubleIn,
  playNineLives,
  playOneTwentyOne,
  playPrisoner,
  playMultipleCountUp,
  playScoreTraining,
  playShanghai,
  playShanghaiRange,
  playSingles,
  playTimedSingles,
  playTuod,
  type ScriptedGame,
} from "./replay-games";

type OkFold = Extract<ReplayFold, { ok: true }>;

function folded(game: ScriptedGame): OkFold {
  const fold = foldReplay(game.header, game.turns);
  if (!fold.ok) throw new Error(`fold skipped: ${fold.reason}`);
  return fold;
}

function presenterFor(game: ScriptedGame) {
  return REPLAY_PRESENTERS[game.header.gameTypeKey as GameTypeKey];
}

function turnCells(game: ScriptedGame): ReplayCell[][] {
  const fold = folded(game);
  return fold.steps.map((step) => presenterFor(game).turn(step, fold.snapshot));
}

function valuesOf(cells: ReplayCell[][], label: string): string[] {
  return cells.map((row) => {
    const cell = row.find((candidate) => candidate.label === label);
    return cell?.kind === "value" ? cell.value : "";
  });
}

function marksOf(cells: ReplayCell[][]): string[][] {
  return cells.map((row) => {
    const cell = row.find((candidate) => candidate.kind === "marks");
    return cell?.kind === "marks" ? [...cell.marks] : [];
  });
}

function sessionLine(game: ScriptedGame) {
  const fold = folded(game);
  return presenterFor(game).session(fold.steps, fold.snapshot);
}

describe("REPLAY_PRESENTERS.CRICKET", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
    ],
  };
  const t20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };
  const miss = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  function playedVisit() {
    const engine = new CricketEngine(config);
    engine.record(t20);
    engine.record(t20);
    engine.record(miss);
    return engine;
  }

  it("shows capped marks and closed count after a visit", () => {
    const engine = playedVisit();
    const [turn] = engine.facts().turns;
    const cells = REPLAY_PRESENTERS.CRICKET.turn(
      { turn, before: initialCricketState(config), after: engine.state() },
      config,
    );
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual(["3", "1/7"]);
  });

  it("ends the session line on darts thrown", () => {
    const engine = playedVisit();
    const [turn] = engine.facts().turns;
    const line = REPLAY_PRESENTERS.CRICKET.session(
      [{ turn, before: initialCricketState(config), after: engine.state() }],
      config,
    );
    expect(line.entries).toEqual([
      { participantId: "p1", label: "Darts", value: "3" },
    ]);
  });
});

describe("REPLAY_PRESENTERS.CRICKET against the clock", () => {
  const timedConfig = {
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
    ],
    durationType: "MINUTES" as const,
    durationValue: 10,
  };
  const hit = (hitTargetNumber: number, hitZoneKey: DartZoneKey) => ({
    hitTargetNumber,
    hitZoneKey,
    locationX: null,
    locationY: null,
  });

  function steps() {
    const engine = new CricketEngine(timedConfig, undefined, "CRICKET_V3");
    const states = [engine.state()];
    const visits = [
      [20, 19, 18].map((n) => hit(n, "TREBLE")),
      [17, 16, 15].map((n) => hit(n, "TREBLE")),
      [hit(25, "INNER_BULL"), hit(25, "INNER_BULL")],
      [20, 20, 20].map((n) => hit(n, "SINGLE")),
    ];
    for (const visit of visits) {
      visit.forEach((dart) => engine.record(dart));
      states.push(engine.state());
    }
    return engine.facts().turns.map((turn, i) => ({
      turn,
      before: states[i]!,
      after: states[i + 1]!,
    }));
  }

  it("names each visit's run and shows the closing visit closed out", () => {
    const cells = steps().map((step) =>
      REPLAY_PRESENTERS.CRICKET.turn(step, timedConfig).map((cell) =>
        cell.kind === "value" ? `${cell.label} ${cell.value}` : "",
      ),
    );
    expect(cells).toEqual([
      ["Run 1", "Marks 9", "Closed 3/7"],
      ["Run 1", "Marks 18", "Closed 6/7"],
      ["Run 1", "Marks 21", "Closed 7/7"],
      ["Run 2", "Marks 3", "Closed 1/7"],
    ]);
  });

  it("ends the session line on the runs finished", () => {
    expect(
      REPLAY_PRESENTERS.CRICKET.session(steps(), timedConfig).entries,
    ).toEqual([{ participantId: "p1", label: "Runs", value: "1" }]);
  });
});

describe("REPLAY_PRESENTERS.CRICKET 1v1", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "G",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const dart = (n: number | null, zone: "TREBLE" | "SINGLE" | "MISS") => ({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });

  function duelVisit() {
    const engine = new CricketEngine(config, undefined, "CRICKET_V2");
    for (const observation of [
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(null, "MISS"),
    ]) {
      engine.record(observation);
    }
    return engine;
  }

  it("adds a Points cell for two seats", () => {
    const engine = duelVisit();
    const turn = engine.facts().turns[1];
    const cells = REPLAY_PRESENTERS.CRICKET.turn(
      { turn, before: initialCricketState(config), after: engine.state() },
      config,
    );
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual(["3", "1/7", "20"]);
  });

  it("ends the two-seat session line on points", () => {
    const engine = duelVisit();
    const turn = engine.facts().turns[1];
    const line = REPLAY_PRESENTERS.CRICKET.session(
      [{ turn, before: initialCricketState(config), after: engine.state() }],
      config,
    );
    expect(line.entries).toEqual([
      { participantId: "p1", label: "Points", value: "0" },
      { participantId: "p2", label: "Points", value: "20" },
    ]);
  });
});

describe("REPLAY_PRESENTERS.TACTICS", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
    ],
  };
  const t20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };
  const miss = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  function playedVisit() {
    const engine = new TacticsEngine(config);
    engine.record(t20);
    engine.record(t20);
    engine.record(miss);
    return engine;
  }

  it("shows capped marks and closed count after a visit", () => {
    const engine = playedVisit();
    const [turn] = engine.facts().turns;
    const cells = REPLAY_PRESENTERS.TACTICS.turn(
      { turn, before: initialTacticsState(config), after: engine.state() },
      config,
    );
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual(["4", "1/9"]);
  });

  it("ends the session line on darts thrown", () => {
    const engine = playedVisit();
    const [turn] = engine.facts().turns;
    const line = REPLAY_PRESENTERS.TACTICS.session(
      [{ turn, before: initialTacticsState(config), after: engine.state() }],
      config,
    );
    expect(line.entries).toEqual([
      { participantId: "p1", label: "Darts", value: "3" },
    ]);
  });
});

describe("REPLAY_PRESENTERS.MICKEY_MOUSE", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
    ],
  };
  const t20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };
  const miss = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  function playedVisit() {
    const engine = new MickeyMouseEngine(config);
    engine.record(t20);
    engine.record(miss);
    engine.record(miss);
    return engine;
  }

  it("shows marks including the dip and the closed count", () => {
    const engine = playedVisit();
    const [turn] = engine.facts().turns;
    const cells = REPLAY_PRESENTERS.MICKEY_MOUSE.turn(
      { turn, before: initialMickeyMouseState(config), after: engine.state() },
      config,
    );
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual(["4", "1/12"]);
  });

  it("ends the session line on darts thrown", () => {
    const engine = playedVisit();
    const [turn] = engine.facts().turns;
    const line = REPLAY_PRESENTERS.MICKEY_MOUSE.session(
      [
        {
          turn,
          before: initialMickeyMouseState(config),
          after: engine.state(),
        },
      ],
      config,
    );
    expect(line.entries).toEqual([
      { participantId: "p1", label: "Darts", value: "3" },
    ]);
  });
});

describe("REPLAY_PRESENTERS.TACTICS 1v1", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "G",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const dart = (n: number | null, zone: "TREBLE" | "SINGLE" | "MISS") => ({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });

  function duelVisit() {
    const engine = new TacticsEngine(config, undefined, "TACTICS_V2");
    for (const observation of [
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(null, "MISS"),
    ]) {
      engine.record(observation);
    }
    return engine;
  }

  it("adds a Points cell for two seats", () => {
    const engine = duelVisit();
    const turn = engine.facts().turns[1];
    const cells = REPLAY_PRESENTERS.TACTICS.turn(
      { turn, before: initialTacticsState(config), after: engine.state() },
      config,
    );
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual(["3", "1/9", "20"]);
  });

  it("ends the two-seat session line on points", () => {
    const engine = duelVisit();
    const turn = engine.facts().turns[1];
    const line = REPLAY_PRESENTERS.TACTICS.session(
      [{ turn, before: initialTacticsState(config), after: engine.state() }],
      config,
    );
    expect(line.entries).toEqual([
      { participantId: "p1", label: "Points", value: "0" },
      { participantId: "p2", label: "Points", value: "20" },
    ]);
  });
});

describe("REPLAY_PRESENTERS", () => {
  describe("501", () => {
    it("shows each seat's remaining after the visit, a checkout at zero", () => {
      expect(valuesOf(turnCells(playFiveOhOne()), "Remaining")).toEqual([
        "20",
        "98",
        "20",
        "95",
        "0",
        "101",
        "0",
      ]);
    });

    it("flags the busted visits only", () => {
      const flagged = turnCells(playFiveOhOne()).map((row) =>
        row.some((cell) => cell.kind === "flag" && cell.label === "Bust"),
      );
      expect(flagged).toEqual([false, false, true, false, false, true, false]);
    });

    it("tells a visit that did not open the leg from a bust", () => {
      const cells = turnCells(playFiveOhOneDoubleIn());
      const flags = cells.map((row) =>
        row.filter((cell) => cell.kind === "flag").map((cell) => cell.label),
      );
      expect(flags).toEqual([["Not open"], ["Bust"], [], ["Bust"]]);
      expect(valuesOf(cells, "Remaining")).toEqual(["60", "60", "32", "32"]);
    });

    it("names the winner of each leg", () => {
      expect(sessionLine(playFiveOhOne()).entries).toEqual([
        {
          participantId: PLAYER_ONE.participantId,
          label: "Leg 1",
          value: "Won",
        },
        {
          participantId: PLAYER_ONE.participantId,
          label: "Leg 2",
          value: "Won",
        },
      ]);
    });
  });

  describe("Bob's 27", () => {
    it("shows the running score the engine held after each visit", () => {
      const game = playBobs27();
      const engineScores = game.liveStates.map((state) =>
        String((state as Bobs27State).seats[0]!.score),
      );

      expect(valuesOf(turnCells(game), "Score")).toEqual(engineScores);
      expect(engineScores).toEqual(["29", "25", "37"]);
    });

    it("draws one curve point per visit, each the engine's seat score", () => {
      const game = playBobs27();
      const { curves, entries } = sessionLine(game);

      expect(curves).toEqual([
        { participantId: PLAYER_ONE.participantId, points: [29, 25, 37] },
      ]);
      expect(curves[0]!.points).toHaveLength(game.turns.length);
      expect(entries).toEqual([
        {
          participantId: PLAYER_ONE.participantId,
          label: "Score",
          value: "37",
        },
      ]);
    });
  });

  describe("Around the Clock", () => {
    it("advances the active target on a hit and holds it on a miss", () => {
      const cells = turnCells(playAroundTheClock());

      expect(valuesOf(cells, "Target")).toEqual(["3", "4", "4"]);
      expect(marksOf(cells)).toEqual([
        ["hit", "hit", "miss"],
        ["miss", "miss", "hit"],
        ["miss", "miss", "miss"],
      ]);
    });

    it("reports where the seat finished", () => {
      expect(sessionLine(playAroundTheClock()).entries).toEqual([
        {
          participantId: PLAYER_ONE.participantId,
          label: "Progress",
          value: "4",
        },
      ]);
    });
  });

  describe("Around the Clock — Nine Lives", () => {
    it("shows the lives left after each visit", () => {
      expect(valuesOf(turnCells(playNineLives()), "Lives")).toEqual([
        "3",
        "2",
        "1",
        "0",
      ]);
    });

    it("reads a seat that ran out of lives as Out", () => {
      expect(sessionLine(playNineLives()).entries[0]!.value).toBe("Out");
    });

    it("shows no Lives cell for a V1 run", () => {
      expect(valuesOf(turnCells(playAroundTheClock()), "Lives")).toEqual([
        "",
        "",
        "",
      ]);
    });
  });

  it("shows 121's target and remaining, and the final target", () => {
    const game = playOneTwentyOne();
    const cells = turnCells(game);

    expect(valuesOf(cells, "Target")).toEqual(["121", "121", "122", "122"]);
    expect(valuesOf(cells, "Remaining")).toEqual(["61", "40", "122", "22"]);
    expect(sessionLine(game).entries).toEqual([
      {
        participantId: PLAYER_ONE.participantId,
        label: "Final target",
        value: "122",
      },
    ]);
  });

  it("shows TUOD's target after each attempt", () => {
    const game = playTuod();

    expect(valuesOf(turnCells(game), "Target")).toEqual(["51", "50", "60"]);
    expect(sessionLine(game).entries[0]!.value).toBe("60");
  });

  it("shows each Score Training seat's running total, and leaves the session total to the replay's summary tiles", () => {
    const game = playScoreTraining();

    expect(valuesOf(turnCells(game), "Total")).toEqual([
      "60",
      "45",
      "160",
      "71",
      "241",
      "211",
    ]);
    expect(sessionLine(game)).toEqual({ entries: [], curves: [] });
  });

  it("shows a Score Training variant's points per visit and as the session line, since the summary tiles add up board scores", () => {
    const game = playMultipleCountUp();

    expect(valuesOf(turnCells(game), "Total")).toEqual(["120", "150"]);
    expect(sessionLine(game).entries).toEqual([
      {
        participantId: PLAYER_ONE.participantId,
        label: "Points",
        value: "150",
      },
    ]);
  });

  it("marks Singles hits against the target each visit was thrown at", () => {
    const cells = turnCells(playSingles());

    expect(valuesOf(cells, "Target")).toEqual(["2", "3", "4"]);
    expect(valuesOf(cells, "Target")).toEqual(
      [2, 3, 4].map((number) => boardTargetLabel({ kind: "NUMBER", number })),
    );
    expect(marksOf(cells)).toEqual([
      ["hit", "hit", "miss"],
      ["miss", "hit", "miss"],
      ["miss", "miss", "miss"],
    ]);
  });

  it("names the run of a timed Singles visit and the best run at the end", () => {
    const game = playTimedSingles();
    const cells = turnCells(game);

    expect(valuesOf(cells, "Run")).toEqual(["1", "1", "2"]);
    expect(marksOf(cells)).toEqual([
      ["hit", "hit", "miss"],
      ["miss", "miss", "miss"],
      ["hit", "miss", "miss"],
    ]);
    expect(sessionLine(game).entries).toMatchObject([
      { label: "Best run", value: "6" },
    ]);
  });

  it("marks the dart that hit each Doubles target", () => {
    const cells = turnCells(playDoubles());

    expect(valuesOf(cells, "Target")).toEqual(["D2", "D3", "D4"]);
    expect(marksOf(cells)).toEqual([
      ["miss", "hit"],
      ["miss", "miss", "miss"],
      ["hit"],
    ]);
  });

  it("marks every dart of a Doubles visit that recorded no outcome a miss", () => {
    const game = playDoublesUnfinished();
    const cells = turnCells(game);

    expect(game.turns.map((turn) => turn.darts.length)).toEqual([2, 2]);
    expect(valuesOf(cells, "Target")).toEqual(["D2", "D2"]);
    expect(marksOf(cells)).toEqual([
      ["miss", "hit"],
      ["miss", "miss"],
    ]);
  });

  it("shows the target each timed Easy visit was thrown at", () => {
    const cells = turnCells(playDoublesTimed());
    expect(valuesOf(cells, "Target")).toEqual(["D1", "D2"]);
  });

  it("shows the target each Challenge visit was thrown at, through a step back", () => {
    const cells = turnCells(playDoublesChallenge());

    expect(valuesOf(cells, "Target")).toEqual(["D1", "D2", "D1"]);
    expect(marksOf(cells)).toEqual([
      ["hit"],
      ["miss", "miss", "miss"],
      ["miss", "miss", "miss"],
    ]);
  });

  it("marks Shanghai hits on each round's number", () => {
    const game = playShanghai();
    const cells = turnCells(game);

    expect(valuesOf(cells, "Target")).toEqual(["2", "3", "4"]);
    expect(marksOf(cells)).toEqual([
      ["hit", "hit", "miss"],
      ["hit", "miss", "miss"],
      ["miss", "miss", "miss"],
    ]);
    expect(sessionLine(game).entries[0]!.value).toBe("4");
  });

  it("marks Shanghai V3 hits on each round's number within an 11-20 range", () => {
    const game = playShanghaiRange();
    const cells = turnCells(game);

    expect(valuesOf(cells, "Target")).toEqual(["12", "13", "14"]);
    expect(marksOf(cells)).toEqual([
      ["hit", "hit", "miss"],
      ["hit", "miss", "miss"],
      ["miss", "miss", "miss"],
    ]);
  });

  it("gives an empty session line to a session with no turns", () => {
    const game = playBobs27();
    const fold = folded(game);

    expect(REPLAY_PRESENTERS.BOBS27.session([], fold.snapshot)).toEqual({
      entries: [],
      curves: [],
    });
  });
});

describe("legsWonIn", () => {
  it("detects a leg win at a set boundary, where current-set legsWon resets", () => {
    const before = {
      sides: [{ sideKey: "A", legsWon: 1, setsWon: 0 }],
      sets: [{ legsWon: { A: 1 }, winner: null }],
    };
    const after = {
      sides: [{ sideKey: "A", legsWon: 0, setsWon: 1 }],
      sets: [
        { legsWon: { A: 2 }, winner: "A" },
        { legsWon: { A: 0 }, winner: null },
      ],
    };
    expect(legsWonIn(after)).toBeGreaterThan(legsWonIn(before));
  });
});

describe("REPLAY_PRESENTERS.BASEBALL", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
    ],
  };
  const on = (hitTargetNumber: number, hitZoneKey: "TREBLE" | "SINGLE") => ({
    hitTargetNumber,
    hitZoneKey,
    locationX: null,
    locationY: null,
  });

  function twoInnings() {
    const engine = new BaseballEngine(config);
    for (const observation of [
      on(1, "TREBLE"),
      on(1, "SINGLE"),
      on(20, "TREBLE"),
      on(2, "SINGLE"),
      on(2, "SINGLE"),
      on(2, "SINGLE"),
    ])
      engine.record(observation);
    return engine;
  }

  it("shows the inning, its runs and the running total after each visit", () => {
    const engine = twoInnings();
    const [, second] = engine.facts().turns;
    const before = new BaseballEngine(config, {
      stages: engine.facts().stages,
      turns: engine.facts().turns.slice(0, 1),
    }).state();
    const cells = REPLAY_PRESENTERS.BASEBALL.turn(
      { turn: second, before, after: engine.state() },
      config,
    );
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual(["2", "3", "7"]);
  });

  it("ends the session line on runs", () => {
    const engine = twoInnings();
    const [turn] = engine.facts().turns;
    const line = REPLAY_PRESENTERS.BASEBALL.session(
      [{ turn, before: initialBaseballState(config), after: engine.state() }],
      config,
    );
    expect(line.entries).toEqual([
      { participantId: "p1", label: "Runs", value: "7" },
    ]);
  });
});

describe("REPLAY_PRESENTERS timed Baseball", () => {
  const cells = turnCells(playBaseballTimed()).slice(-2);

  it("leads with the game and starts its innings over", () => {
    expect(valuesOf(cells, "Game")).toEqual(["1", "2"]);
    expect(valuesOf(cells, "Inning")).toEqual(["9", "1"]);
  });

  it("totals the runs of every game", () => {
    expect(valuesOf(cells, "Runs")).toEqual(["1", "3"]);
    expect(valuesOf(cells, "Total")).toEqual(["9", "12"]);
    expect(sessionLine(playBaseballTimed()).entries).toEqual([
      { participantId: PLAYER_ONE.participantId, label: "Runs", value: "12" },
    ]);
  });

  it("shows no game for nine innings", () => {
    const [first] = turnCells(playBaseballDuel());
    expect(first.map((cell) => cell.label)).not.toContain("Game");
  });
});

describe("REPLAY_PRESENTERS two-seat Baseball and Nine Lives", () => {
  it("reads each Baseball seat's own inning, runs and total", () => {
    const cells = turnCells(playBaseballDuel());
    expect(valuesOf(cells, "Inning")).toEqual(["1", "1", "2", "2"]);
    expect(valuesOf(cells, "Runs")).toEqual(["4", "1", "1", "3"]);
    expect(valuesOf(cells, "Total")).toEqual(["4", "1", "5", "4"]);
  });

  it("ends the Baseball session line on both seats' runs", () => {
    expect(sessionLine(playBaseballDuel()).entries).toEqual([
      { participantId: PLAYER_ONE.participantId, label: "Runs", value: "5" },
      { participantId: PLAYER_TWO.participantId, label: "Runs", value: "4" },
    ]);
  });

  it("shows each Nine Lives seat's own lives after its visit", () => {
    expect(valuesOf(turnCells(playNineLivesDuel()), "Lives")).toEqual([
      "3",
      "2",
      "2",
      "1",
      "1",
      "0",
    ]);
  });

  it("ends the Nine Lives session with the survivor's win and the other seat out", () => {
    const game = playNineLivesDuel();
    expect(game.finalState).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
    const entries = sessionLine(game).entries;
    expect(entries).toHaveLength(2);
    expect(entries[1]).toMatchObject({
      participantId: PLAYER_TWO.participantId,
      value: "Out",
    });
    expect(entries[0]!.value).not.toBe("Out");
  });
});

describe("REPLAY_PRESENTERS.BULL_500", () => {
  const config = {
    target: 500 as const,
    live_number: 20 as const,
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
    ],
  };
  const hit = (
    hitTargetNumber: number | null,
    hitZoneKey: "OUTER_SINGLE" | "TREBLE" | "OUTER_BULL" | "MISS",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: null, locationY: null });
  const bull = hit(25, "OUTER_BULL");
  const t20 = hit(20, "TREBLE");

  function cellsAfter(darts: ReturnType<typeof hit>[]) {
    const engine = new Bull500Engine(config);
    for (const dart of darts) engine.record(dart);
    const [turn] = engine.facts().turns;
    const before = new Bull500Engine(config).state();
    const cells = REPLAY_PRESENTERS.BULL_500.turn(
      { turn, before, after: engine.state() },
      config,
    );
    return cells.map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the points the visit booked, Scored, and the running total", () => {
    expect(cellsAfter([bull, t20, hit(20, "OUTER_SINGLE")])).toEqual([
      "80",
      "Scored",
      "80",
    ]);
  });

  it("marks a visit with no bull Locked", () => {
    expect(
      cellsAfter([
        hit(20, "OUTER_SINGLE"),
        hit(20, "OUTER_SINGLE"),
        hit(20, "OUTER_SINGLE"),
      ]),
    ).toEqual(["0", "Locked", "0"]);
  });

  it("marks a bull that left no scoring dart Bull", () => {
    expect(cellsAfter([hit(null, "MISS"), hit(null, "MISS"), bull])).toEqual([
      "0",
      "Bull",
      "0",
    ]);
  });

  it("books a later visit against the total the earlier visits left", () => {
    const engine = new Bull500Engine(config);
    for (const dart of [bull, t20, hit(20, "OUTER_SINGLE")])
      engine.record(dart);
    const afterFirst = engine.state();
    for (const dart of [bull, hit(20, "OUTER_SINGLE"), hit(20, "OUTER_SINGLE")])
      engine.record(dart);
    const turn = engine.facts().turns[1];
    const cells = REPLAY_PRESENTERS.BULL_500.turn(
      { turn, before: afterFirst, after: engine.state() },
      config,
    );
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual(["40", "Scored", "120"]);
  });

  it("books the visit that opens a new timed run at its own points", () => {
    const { seats } = config;
    const timed = {
      target: 500 as const,
      liveNumber: 20 as const,
      durationType: "MINUTES" as const,
      durationValue: 10,
      seats,
    };
    const engine = new Bull500Engine(timed);
    for (let visit = 0; visit < 5; visit++)
      for (const dart of [bull, t20, t20]) engine.record(dart);
    const before = engine.state();
    for (const dart of [bull, t20, hit(null, "MISS")]) engine.record(dart);
    const cells = REPLAY_PRESENTERS.BULL_500.turn(
      { turn: engine.facts().turns[5], before, after: engine.state() },
      timed,
    );
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual(["60", "Scored", "60"]);
  });

  it("ends the session line on the seat's total", () => {
    const engine = new Bull500Engine(config);
    for (const dart of [bull, t20, t20]) engine.record(dart);
    const [turn] = engine.facts().turns;
    const line = REPLAY_PRESENTERS.BULL_500.session(
      [
        {
          turn,
          before: new Bull500Engine(config).state(),
          after: engine.state(),
        },
      ],
      config,
    );
    expect(line.entries).toEqual([
      { participantId: "p1", label: "Total", value: "120" },
    ]);
  });
});

describe("REPLAY_PRESENTERS under the settings versions", () => {
  const seat = (participantRef: string, sideKey: string) => ({
    participantRef,
    displayName: participantRef,
    sideKey,
    participantTypeKey: "PLAYER" as const,
  });
  const hit = (
    hitTargetNumber: number,
    hitZoneKey: "OUTER_SINGLE" | "TREBLE" | "OUTER_BULL",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: null, locationY: null });
  const texts = (cells: { kind: string; value?: unknown }[]) =>
    cells.map((cell) => (cell.kind === "value" ? cell.value : ""));

  it("books a Bull 500 visit on the chosen live number", () => {
    const config = {
      target: 300 as const,
      liveNumber: "19" as const,
      durationType: "UNTIMED" as const,
      durationValue: null,
      seats: [seat("p1", "A")],
    };
    const engine = new Bull500Engine(config);
    const before = engine.state();
    for (const dart of [
      hit(25, "OUTER_BULL"),
      hit(19, "TREBLE"),
      hit(20, "TREBLE"),
    ])
      engine.record(dart);
    const cells = REPLAY_PRESENTERS.BULL_500.turn(
      { turn: engine.facts().turns[0], before, after: engine.state() },
      config,
    );
    expect(texts(cells)).toEqual(["57", "Scored", "57"]);
  });

  it("reads a Blackjack visit that closed its round, and ends on rounds won", () => {
    const config = { rounds: 2, seats: [seat("p1", "A"), seat("p2", "B")] };
    const engine = new BlackjackDartsEngine(config);
    const single = (n: number) => hit(n, "OUTER_SINGLE");
    for (const dart of [single(5), single(5), single(5)]) engine.record(dart);
    const before = engine.state();
    for (const dart of [single(6), single(6), single(6)]) engine.record(dart);
    const step = {
      turn: engine.facts().turns[1],
      before,
      after: engine.state(),
    };
    expect(texts(REPLAY_PRESENTERS.BLACKJACK_DARTS.turn(step, config))).toEqual(
      ["18", "18"],
    );
    expect(
      REPLAY_PRESENTERS.BLACKJACK_DARTS.session([step], config).entries,
    ).toEqual([
      { participantId: "p1", label: "Rounds", value: "0" },
      { participantId: "p2", label: "Rounds", value: "1" },
    ]);
  });
});

describe("REPLAY_PRESENTERS.FIVES", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "G",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const hit = (
    hitTargetNumber: number | null,
    hitZoneKey: "OUTER_SINGLE" | "MISS",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: null, locationY: null });

  function cellsAfter(darts: ReturnType<typeof hit>[]) {
    const engine = new FivesEngine(config);
    for (const dart of darts) engine.record(dart);
    const [turn] = engine.facts().turns;
    const before = new FivesEngine(config).state();
    const cells = REPLAY_PRESENTERS.FIVES.turn(
      { turn, before, after: engine.state() },
      config,
    );
    return cells.map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the visit total, its fives points and the running total", () => {
    expect(
      cellsAfter([
        hit(20, "OUTER_SINGLE"),
        hit(20, "OUTER_SINGLE"),
        hit(5, "OUTER_SINGLE"),
      ]),
    ).toEqual(["45", "+9", "9"]);
  });

  it("marks an off-board visit Void", () => {
    expect(
      cellsAfter([
        hit(20, "OUTER_SINGLE"),
        hit(20, "OUTER_SINGLE"),
        hit(null, "MISS"),
      ]),
    ).toEqual(["40", "Void", "0"]);
  });

  it("marks an overshooting visit Bust and keeps the total", () => {
    const t20 = {
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE" as const,
      locationX: null,
      locationY: null,
    };
    const missVisit = [hit(null, "MISS"), hit(null, "MISS"), hit(null, "MISS")];
    const at50 = [
      t20,
      t20,
      t20,
      ...missVisit,
      t20,
      hit(5, "OUTER_SINGLE"),
      hit(5, "OUTER_SINGLE"),
      ...missVisit,
    ];
    const engine = new FivesEngine(config);
    for (const dart of at50) engine.record(dart);
    const before = engine.state();
    for (const n of [10, 10, 5]) engine.record(hit(n, "OUTER_SINGLE"));
    const turn = engine.facts().turns.at(-1)!;
    const cells = REPLAY_PRESENTERS.FIVES.turn(
      { turn, before, after: engine.state() },
      config,
    );
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual(["25", "Bust", "50"]);
  });

  it("shows a plain zero for a total that does not divide by 5", () => {
    expect(
      cellsAfter([
        hit(20, "OUTER_SINGLE"),
        hit(20, "OUTER_SINGLE"),
        hit(3, "OUTER_SINGLE"),
      ]),
    ).toEqual(["43", "0", "0"]);
  });

  it("ends the session line on each seat's total", () => {
    const engine = new FivesEngine(config);
    for (const n of [20, 20, 5]) engine.record(hit(n, "OUTER_SINGLE"));
    const [turn] = engine.facts().turns;
    const line = REPLAY_PRESENTERS.FIVES.session(
      [
        {
          turn,
          before: new FivesEngine(config).state(),
          after: engine.state(),
        },
      ],
      config,
    );
    expect(line.entries).toEqual([
      { participantId: "p1", label: "Total", value: "9" },
      { participantId: "p2", label: "Total", value: "0" },
    ]);
  });
});

describe("REPLAY_PRESENTERS.ACE", () => {
  const config = {
    rounds: 3,
    drawSeed: 7,
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "G",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const target = aceTargetFor(config.drawSeed, 0);
  const onTarget =
    target === 25
      ? { hitTargetNumber: 25, hitZoneKey: "INNER_BULL" as const }
      : { hitTargetNumber: target, hitZoneKey: "TREBLE" as const };
  const miss = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
  };
  const throwDarts = (darts: (typeof miss | typeof onTarget)[]) => {
    const engine = new AceEngine(config);
    for (const dart of darts)
      engine.record({ ...dart, locationX: null, locationY: null });
    return engine;
  };

  it("shows the board total, the Ace points booked and the running total", () => {
    const engine = throwDarts([onTarget, miss, miss]);
    const [turn] = engine.facts().turns;
    const cells = REPLAY_PRESENTERS.ACE.turn(
      { turn, before: new AceEngine(config).state(), after: engine.state() },
      config,
    );
    const points = target === 25 ? 6 : 3;
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual([String(turn.totalScore), `+${points}`, String(points)]);
  });

  it("shows a plain zero for a visit that missed the target", () => {
    const engine = throwDarts([miss, miss, miss]);
    const [turn] = engine.facts().turns;
    const cells = REPLAY_PRESENTERS.ACE.turn(
      { turn, before: new AceEngine(config).state(), after: engine.state() },
      config,
    );
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual(["0", "0", "0"]);
  });

  it("ends the session line on each seat's total", () => {
    const engine = throwDarts([onTarget, miss, miss]);
    const [turn] = engine.facts().turns;
    const line = REPLAY_PRESENTERS.ACE.session(
      [{ turn, before: new AceEngine(config).state(), after: engine.state() }],
      config,
    );
    expect(line.entries).toEqual([
      {
        participantId: "p1",
        label: "Total",
        value: String(target === 25 ? 6 : 3),
      },
      { participantId: "p2", label: "Total", value: "0" },
    ]);
  });
});

describe("REPLAY_PRESENTERS.KILLER", () => {
  const config = {
    lives: 3 as const,
    seatNumbers: [5, 12],
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "G",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const double = (hitTargetNumber: number) => ({
    hitTargetNumber,
    hitZoneKey: "DOUBLE" as const,
    locationX: null,
    locationY: null,
  });

  function oneVisit() {
    const engine = new KillerEngine(config);
    for (const n of [5, 12, 12]) engine.record(double(n));
    return engine;
  }

  it("shows the thrower's lives and the lives taken this visit", () => {
    const engine = oneVisit();
    const [turn] = engine.facts().turns;
    const before = new KillerEngine(config).state();
    const cells = REPLAY_PRESENTERS.KILLER.turn(
      { turn, before, after: engine.state() },
      config,
    );
    expect(cells).toEqual([
      { kind: "value", label: "Lives", value: "3" },
      { kind: "value", label: "Taken", value: "2" },
    ]);
  });

  it("ends the session line on lives", () => {
    const engine = oneVisit();
    const [turn] = engine.facts().turns;
    const line = REPLAY_PRESENTERS.KILLER.session(
      [
        {
          turn,
          before: new KillerEngine(config).state(),
          after: engine.state(),
        },
      ],
      config,
    );
    expect(line.entries).toEqual([
      { participantId: "p1", label: "Lives", value: "3" },
      { participantId: "p2", label: "Lives", value: "1" },
    ]);
  });
});

describe("REPLAY_PRESENTERS.FOLLOW_THE_LEADER", () => {
  const config = {
    lives: 3 as const,
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "G",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const hit = (
    hitTargetNumber: number | null,
    hitZoneKey: "TREBLE" | "OUTER_SINGLE" | "MISS",
  ) => ({ hitTargetNumber, hitZoneKey, locationX: null, locationY: null });
  const t18 = hit(18, "TREBLE");
  const s18 = hit(18, "OUTER_SINGLE");

  const miss = hit(null, "MISS");

  function stepsFor(record: (engine: FollowTheLeaderEngine) => void) {
    const engine = new FollowTheLeaderEngine(config);
    record(engine);
    const { stages, turns } = engine.facts();
    return turns.map((turn, i) => ({
      turn,
      before: foldFollowTheLeaderState(
        { stages, turns: turns.slice(0, i) },
        config,
      ),
      after: foldFollowTheLeaderState(
        { stages, turns: turns.slice(0, i + 1) },
        config,
      ),
    }));
  }

  function steps() {
    return stepsFor((engine) => {
      for (const input of [t18, s18, s18, s18, { kind: "KEEP" as const }, t18])
        engine.record(input);
      engine.record({ kind: "STOP" });
    });
  }

  it("shows Retry for a setting dart that landed off the board", () => {
    const retries = stepsFor((engine) => {
      for (const input of [miss, t18, s18, s18, s18, miss, t18])
        engine.record(input);
    }).map((step) => REPLAY_PRESENTERS.FOLLOW_THE_LEADER.turn(step, config)[1]);
    expect(retries).toEqual([
      { kind: "value", label: "Result", value: "Retry" },
      { kind: "value", label: "Result", value: "Set" },
      { kind: "value", label: "Result", value: "Fail" },
      { kind: "value", label: "Result", value: "Retry" },
      { kind: "value", label: "Result", value: "Set" },
    ]);
  });

  it("shows the thrower's lives and the visit's result", () => {
    const cells = steps().map((step) =>
      REPLAY_PRESENTERS.FOLLOW_THE_LEADER.turn(step, config),
    );
    expect(cells).toEqual([
      [
        { kind: "value", label: "Lives", value: "3" },
        { kind: "value", label: "Result", value: "Set" },
      ],
      [
        { kind: "value", label: "Lives", value: "2" },
        { kind: "value", label: "Result", value: "Fail" },
      ],
      [
        { kind: "value", label: "Lives", value: "3" },
        { kind: "value", label: "Result", value: "Keep" },
      ],
      [
        { kind: "value", label: "Lives", value: "2" },
        { kind: "value", label: "Result", value: "Match" },
      ],
    ]);
  });

  it("ends the session line on lives", () => {
    const line = REPLAY_PRESENTERS.FOLLOW_THE_LEADER.session(steps(), config);
    expect(line.entries).toEqual([
      { participantId: "p1", label: "Lives", value: "3" },
      { participantId: "p2", label: "Lives", value: "2" },
    ]);
  });
});

describe("REPLAY_PRESENTERS.PRISONER", () => {
  const config = {
    darts: 3 as const,
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "G",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const located = (
    n: number,
    zone: "OUTER_SINGLE" | "INNER_SINGLE" | "DOUBLE",
  ) => {
    const point = zoneCentroid(n, zone);
    if (!point) throw new Error("no centroid");
    return {
      hitTargetNumber: n,
      hitZoneKey: zone,
      locationX: point.x,
      locationY: point.y,
    };
  };
  const miss = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };
  const bull = {
    hitTargetNumber: 25,
    hitZoneKey: "OUTER_BULL" as const,
    locationX: 10,
    locationY: 0,
  };

  function steps() {
    const engine = new PrisonerEngine(config);
    for (const input of [
      located(1, "INNER_SINGLE"),
      located(1, "OUTER_SINGLE"),
      located(2, "OUTER_SINGLE"),
      located(1, "OUTER_SINGLE"),
      miss,
      bull,
      located(3, "OUTER_SINGLE"),
      located(4, "OUTER_SINGLE"),
      located(5, "INNER_SINGLE"),
      located(5, "OUTER_SINGLE"),
    ])
      engine.record(input);
    const { stages, turns } = engine.facts();
    return turns.map((turn, i) => ({
      turn,
      before: foldPrisonerState({ stages, turns: turns.slice(0, i) }, config),
      after: foldPrisonerState(
        { stages, turns: turns.slice(0, i + 1) },
        config,
      ),
    }));
  }

  it("shows the thrower's darts held after the visit and what each dart did", () => {
    const cells = steps().map((step) =>
      REPLAY_PRESENTERS.PRISONER.turn(step, config),
    );
    expect(cells).toEqual([
      [
        { kind: "value", label: "Darts", value: "3" },
        {
          kind: "value",
          label: "Result",
          value: "Prison, Advance and capture, Advance",
        },
      ],
      [
        { kind: "value", label: "Darts", value: "2" },
        { kind: "value", label: "Result", value: "Advance, Miss, Prison" },
      ],
      [
        { kind: "value", label: "Darts", value: "2" },
        { kind: "value", label: "Result", value: "Advance, Advance, Prison" },
      ],
      [
        { kind: "value", label: "Darts", value: "3" },
        { kind: "value", label: "Result", value: "Capture" },
      ],
    ]);
  });

  it("reads a double as the advance under Prisoner V2's setting", () => {
    const settings = { ...config, advanceWith: "DOUBLE" as const };
    const engine = new PrisonerEngine(settings);
    for (const input of [
      located(1, "DOUBLE"),
      located(2, "OUTER_SINGLE"),
      miss,
    ])
      engine.record(input);
    const { stages, turns } = engine.facts();
    const [before, after] = [[], turns].map((played) =>
      foldPrisonerState({ stages, turns: played }, settings),
    );
    const step = { turn: turns[0], before, after };
    expect(REPLAY_PRESENTERS.PRISONER.turn(step, settings)[1]).toMatchObject({
      label: "Result",
      value: "Advance, Miss, Miss",
    });
  });

  it("replays a stored game to the live engine's state after every visit", () => {
    const game = playPrisoner();
    const fold = folded(game);
    expect(fold.steps.map((step) => step.after)).toEqual(game.liveStates);
    expect(valuesOf(turnCells(game), "Darts")).toEqual([
      "3",
      "2",
      "2",
      "3",
      "2",
      "3",
      "3",
    ]);
    expect(valuesOf(turnCells(game), "Result")).toEqual([
      "Prison, Advance and capture, Advance",
      "Advance, Miss, Prison",
      "Advance, Advance, Prison",
      "Capture",
      "Miss, Miss",
      "Miss, Miss, Miss",
      "Advance, Advance, Advance",
    ]);
  });

  it("ends the session line on darts held", () => {
    const line = REPLAY_PRESENTERS.PRISONER.session(steps(), config);
    expect(line.entries).toEqual([
      { participantId: "p1", label: "Darts", value: "2" },
      { participantId: "p2", label: "Darts", value: "3" },
    ]);
  });
});

describe("REPLAY_PRESENTERS.GOTCHA", () => {
  const config = {
    target: 301 as const,
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Guest",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };

  function lastCells(visits: number[]) {
    const engine = new GotchaEngine(config);
    for (const visit of visits.slice(0, -1)) engine.record(visit);
    const before = engine.state();
    engine.record(visits.at(-1)!);
    const turn = engine.facts().turns.at(-1)!;
    const cells = REPLAY_PRESENTERS.GOTCHA.turn(
      { turn, before, after: engine.state() },
      config,
    );
    return cells.map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the visit, the points booked and the running total", () => {
    expect(lastCells([60])).toEqual(["60", "+60", "60"]);
  });

  it("marks a kill and a bust", () => {
    expect(lastCells([100, 60, 0, 40])).toEqual(["40", "Kill", "100"]);
    expect(lastCells([180, 0, 100, 0, 60])).toEqual(["60", "Bust", "280"]);
  });
});

describe("REPLAY_PRESENTERS.OVERS", () => {
  const config = {
    lives: 3 as const,
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Guest",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };

  function lastCells(visits: number[]) {
    const engine = new OversEngine(config);
    for (const visit of visits.slice(0, -1)) engine.record(visit);
    const before = engine.state();
    engine.record(visits.at(-1)!);
    const turn = engine.facts().turns.at(-1)!;
    const cells = REPLAY_PRESENTERS.OVERS.turn(
      { turn, before, after: engine.state() },
      config,
    );
    return cells.map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the target faced, how the visit went and the lives left", () => {
    expect(lastCells([60])).toEqual(["—", "Set", "3"]);
    expect(lastCells([60, 50, 40])).toEqual(["60", "Fail", "2"]);
    expect(lastCells([60, 50, 70])).toEqual(["60", "Beat", "3"]);
  });
});

describe("REPLAY_PRESENTERS.KNOCKOUT", () => {
  const config = {
    strikes: 3 as const,
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Guest",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
      {
        participantRef: "p3",
        displayName: "Jo",
        sideKey: "C",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };

  function lastCells(visits: number[]) {
    const engine = new KnockoutEngine(config);
    for (const visit of visits.slice(0, -1)) engine.record(visit);
    const before = engine.state();
    engine.record(visits.at(-1)!);
    const turn = engine.facts().turns.at(-1)!;
    const cells = REPLAY_PRESENTERS.KNOCKOUT.turn(
      { turn, before, after: engine.state() },
      config,
    );
    return cells.map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the shared target faced, how the visit went and the strikes", () => {
    expect(lastCells([60])).toEqual(["—", "Set", "0"]);
    expect(lastCells([60, 50])).toEqual(["60", "Strike", "1"]);
    expect(lastCells([60, 50, 60])).toEqual(["60", "Survived", "0"]);
  });
});

describe("REPLAY_PRESENTERS.HIGH_AND_LOW", () => {
  const config = {
    lives: 3 as const,
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Guest",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
      {
        participantRef: "p3",
        displayName: "Jo",
        sideKey: "C",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };

  function lastCells(visits: number[]) {
    const engine = new HighAndLowEngine(config);
    for (const visit of visits.slice(0, -1)) engine.record(visit);
    const before = engine.state();
    engine.record(visits.at(-1)!);
    const turn = engine.facts().turns.at(-1)!;
    const cells = REPLAY_PRESENTERS.HIGH_AND_LOW.turn(
      { turn, before, after: engine.state() },
      config,
    );
    return cells.map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the target faced, how the visit went and the lives left", () => {
    expect(lastCells([60])).toEqual(["—", "Set", "3"]);
    expect(lastCells([60, 70])).toEqual(["60", "Beat", "3"]);
    expect(lastCells([60, 50])).toEqual(["60", "Miss", "2"]);
    expect(lastCells([60, 50, 40])).toEqual(["60", "Set", "2"]);
  });
});

describe("REPLAY_PRESENTERS.SHOOT_OUT", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const on = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("OUTER_SINGLE" as const),
    locationX: null,
    locationY: null,
  });

  function closingCells(numbers: (number | null)[]) {
    const engine = new ShootOutEngine(config);
    for (const n of numbers.slice(0, -3)) engine.record(on(n));
    const before = engine.state();
    for (const n of numbers.slice(-3)) engine.record(on(n));
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.SHOOT_OUT.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the numbers a visit closed, its points and the total", () => {
    expect(closingCells([20, 19, null])).toEqual(["20 19", "40", "40"]);
    expect(closingCells([20, 19, null, null, null, null])).toEqual([
      "—",
      "0",
      "0",
    ]);
  });
});

describe("REPLAY_PRESENTERS.SCRAM", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const on = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("OUTER_SINGLE" as const),
    locationX: null,
    locationY: null,
  });

  function closingCells(numbers: (number | null)[]) {
    const engine = new ScramEngine(config);
    for (const n of numbers.slice(0, -3)) engine.record(on(n));
    const before = engine.state();
    for (const n of numbers.slice(-3)) engine.record(on(n));
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.SCRAM.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the Stopper's visit as scoring nothing", () => {
    expect(closingCells([20, 19, null])).toEqual(["Stopper", "0", "0"]);
  });

  it("shows the Scorer's points on open targets and the total", () => {
    expect(closingCells([20, 19, null, 20, 18, 25])).toEqual([
      "Scorer",
      "43",
      "43",
    ]);
  });
});

describe("REPLAY_PRESENTERS.STEEPLECHASE", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const on = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("INNER_SINGLE" as const),
    locationX: null,
    locationY: null,
  });

  function lastVisitCells(visits: (number | null)[][]) {
    const engine = new SteeplechaseEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const n of visit) engine.record(on(n));
    const before = engine.state();
    for (const n of visits.at(-1)!) engine.record(on(n));
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.STEEPLECHASE.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the segment faced, whether the visit cleared it and the segments cleared", () => {
    expect(lastVisitCells([[null, 20]])).toEqual(["20", "Clear", "1"]);
    expect(
      lastVisitCells([[20], [null, null, null], [null, null, null]]),
    ).toEqual(["1", "Miss", "1"]);
  });
});

describe("REPLAY_PRESENTERS.MULLIGAN", () => {
  const config = {
    numbers: [17, 14, 20, 9, 11, 3],
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const treble = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("TREBLE" as const),
    locationX: null,
    locationY: null,
  });

  function lastVisitCells(visits: (number | null)[][]) {
    const engine = new MulliganEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const n of visit) engine.record(treble(n));
    const before = engine.state();
    for (const n of visits.at(-1)!) engine.record(treble(n));
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.MULLIGAN.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the target the visit started on, its marks and the numbers closed", () => {
    expect(lastVisitCells([[17, null, 17]])).toEqual(["17", "2", "0"]);
    expect(
      lastVisitCells([
        [17, 17, null],
        [null, null, null],
        [17, 14, null],
      ]),
    ).toEqual(["17", "2", "1"]);
  });
});

describe("REPLAY_PRESENTERS.BINGO_DARTS", () => {
  const config = {
    cards: [
      [3, 9, 11, 14, 17],
      [1, 2, 4, 5, 6],
    ],
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const treble = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("TREBLE" as const),
    locationX: null,
    locationY: null,
  });

  function lastVisitCells(visits: (number | null)[][]) {
    const engine = new BingoDartsEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const n of visit) engine.record(treble(n));
    const before = engine.state();
    for (const n of visits.at(-1)!) engine.record(treble(n));
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.BINGO_DARTS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the marks the visit added and the numbers closed after it", () => {
    expect(lastVisitCells([[17, null, 20]])).toEqual(["3", "1/5"]);
    expect(
      lastVisitCells([
        [17, 17, null],
        [null, null, null],
        [14, 9, 1],
      ]),
    ).toEqual(["6", "3/5"]);
  });
});

describe("REPLAY_PRESENTERS.SHOVE_HAPENNY", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const treble = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("TREBLE" as const),
    locationX: null,
    locationY: null,
  });

  function lastVisitCells(visits: (number | null)[][]) {
    const engine = new ShoveHapennyEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const n of visit) engine.record(treble(n));
    const before = engine.state();
    for (const n of visits.at(-1)!) engine.record(treble(n));
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.SHOVE_HAPENNY.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the marks the visit added, its gifts and the beds closed after it", () => {
    expect(lastVisitCells([[1, null, 20]])).toEqual(["3", "0", "1/9"]);
    expect(
      lastVisitCells([
        [1, null, null],
        [null, null, null],
        [1, 2, 3],
      ]),
    ).toEqual(["6", "3", "3/9"]);
  });
});

describe("REPLAY_PRESENTERS.NOUGHTS_AND_CROSSES", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const treble = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("TREBLE" as const),
    locationX: null,
    locationY: null,
  });

  function lastVisitCells(visits: (number | null)[][]) {
    const engine = new NoughtsAndCrossesEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const n of visit) engine.record(treble(n));
    const before = engine.state();
    for (const n of visits.at(-1)!) engine.record(treble(n));
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.NOUGHTS_AND_CROSSES.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the squares the visit claimed and the thrower's squares after it", () => {
    expect(lastVisitCells([[9, null, 20]])).toEqual(["1", "1"]);
    expect(
      lastVisitCells([
        [9, null, null],
        [5, null, null],
        [7, 9, 20],
      ]),
    ).toEqual(["1", "2"]);
  });
});

describe("REPLAY_PRESENTERS.BOWLS_DARTS", () => {
  const config = {
    target: 21,
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const treble = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("TREBLE" as const),
    locationX: null,
    locationY: null,
  });

  function lastVisitCells(visits: (number | null)[][]) {
    const engine = new BowlsDartsEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const n of visit) engine.record(treble(n));
    const before = engine.state();
    for (const n of visits.at(-1)!) engine.record(treble(n));
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.BOWLS_DARTS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the points the visit scored and the thrower's score after it", () => {
    // Jack 14: Jo's 11, 17, 20 (3, 3, 6) open the end; your 14, 15, 18
    // (0, 1, 4) close it with two darts inside Jo's best.
    expect(lastVisitCells([[14], [11, 17, 20]])).toEqual(["0", "0"]);
    expect(lastVisitCells([[14], [11, 17, 20], [14, 15, 18]])).toEqual([
      "2",
      "2",
    ]);
  });
});

describe("REPLAY_PRESENTERS.LAWN_DARTS", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const bull = (ringer: boolean) => ({
    hitTargetNumber: 25,
    hitZoneKey: ringer ? ("INNER_BULL" as const) : ("OUTER_BULL" as const),
    locationX: null,
    locationY: null,
  });

  function lastVisitCells(visits: boolean[][]) {
    const engine = new LawnDartsEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const n of visit) engine.record(bull(n));
    const before = engine.state();
    for (const n of visits.at(-1)!) engine.record(bull(n));
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.LAWN_DARTS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the visit's ringers and the thrower's total after it", () => {
    // You throw two ringers; Jo's one settles the round: you gain 3.
    expect(lastVisitCells([[true, true]])).toEqual(["2", "0"]);
    expect(
      lastVisitCells([
        [false, false],
        [true, false],
      ]),
    ).toEqual(["1", "3"]);
  });
});

describe("REPLAY_PRESENTERS.SNOOKER_DARTS", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const single = (hitTargetNumber: number | null, call?: number) => ({
    hitTargetNumber,
    hitZoneKey:
      hitTargetNumber === null ? ("MISS" as const) : ("INNER_SINGLE" as const),
    locationX: null,
    locationY: null,
    ...(call !== undefined && {
      intent: { intendedTargetNumber: call, intendedZoneKey: null },
    }),
  });

  function lastBreakCells(breaks: ReturnType<typeof single>[][]) {
    const engine = new SnookerDartsEngine(config);
    for (const visit of breaks.slice(0, -1))
      for (const dart of visit) engine.record(dart);
    const before = engine.state();
    for (const dart of breaks.at(-1)!) engine.record(dart);
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.SNOOKER_DARTS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the break's pots and the points it scored", () => {
    // A red, the pink, then a miss: two pots, 7 points.
    expect(lastBreakCells([[single(4), single(20, 20), single(null)]])).toEqual(
      ["2", "7"],
    );
  });
});

describe("REPLAY_PRESENTERS.BATTLESHIP_DARTS", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const dart = (declaredResultKey: DartDeclarationKey) => ({
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
    declaredResultKey,
  });

  function lastVisitCells(visits: ReturnType<typeof dart>[][]) {
    const engine = new BattleshipDartsEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const each of visit) engine.record(each);
    const before = engine.state();
    for (const each of visits.at(-1)!) engine.record(each);
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.BATTLESHIP_DARTS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the visit's declared hits and the ships they sank", () => {
    expect(
      lastVisitCells([
        [dart("HIT_CRUISER"), dart("SUNK_SUBMARINE"), dart("MISS")],
      ]),
    ).toEqual(["2", "1"]);
  });
});

describe("REPLAY_PRESENTERS.NEIGHBOURS", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const dart = (hitTargetNumber: number, hitZoneKey: DartZoneKey) => ({
    hitTargetNumber,
    hitZoneKey,
    locationX: null,
    locationY: null,
  });

  function lastVisitCells(visits: ReturnType<typeof dart>[][]) {
    const engine = new NeighboursEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const each of visit) engine.record(each);
    const before = engine.state();
    for (const each of visits.at(-1)!) engine.record(each);
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.NEIGHBOURS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the targets the visit marked and the thrower's card", () => {
    expect(
      lastVisitCells([
        [
          dart(1, "INNER_SINGLE"),
          dart(2, "INNER_SINGLE"),
          dart(3, "INNER_SINGLE"),
        ],
        [
          dart(4, "INNER_SINGLE"),
          dart(5, "INNER_SINGLE"),
          dart(6, "INNER_SINGLE"),
        ],
        [dart(6, "TREBLE"), dart(1, "INNER_SINGLE"), dart(20, "TREBLE")],
      ]),
    ).toEqual(["6", "9/23"]);
  });
});

describe("REPLAY_PRESENTERS.TENNIS_DARTS", () => {
  const config = {
    sets: 1 as const,
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const treble = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("TREBLE" as const),
    locationX: null,
    locationY: null,
  });

  function lastVisitCells(visits: (number | null)[][]) {
    const engine = new TennisDartsEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const n of visit) engine.record(treble(n));
    const before = engine.state();
    for (const n of visits.at(-1)!) engine.record(treble(n));
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.TENNIS_DARTS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the visit's half total and the thrower's points won after it", () => {
    expect(lastVisitCells([[9, null, 20]])).toEqual(["27", "0"]);
    expect(
      lastVisitCells([
        [5, null, null],
        [7, 9, 20],
      ]),
    ).toEqual(["48", "1"]);
  });
});

describe("REPLAY_PRESENTERS.ACES", () => {
  const config = {
    sets: 1 as const,
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const treble = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("TREBLE" as const),
    locationX: null,
    locationY: null,
  });

  function lastVisitCells(visits: (number | null)[][]) {
    const engine = new AcesEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const n of visit) engine.record(treble(n));
    const before = engine.state();
    for (const n of visits.at(-1)!) engine.record(treble(n));
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.ACES.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the visit's every-dart total and the thrower's points won after it", () => {
    expect(lastVisitCells([[9, null, 20]])).toEqual(["87", "0"]);
    expect(
      lastVisitCells([
        [5, null, null],
        [7, 9, 20],
      ]),
    ).toEqual(["108", "1"]);
  });
});

describe("REPLAY_PRESENTERS.BLACKJACK_DARTS", () => {
  const config = {
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const single = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "OUTER_SINGLE" as const,
    locationX: null,
    locationY: null,
  });
  const STICK = { kind: "STICK" as const };

  function lastVisitCells(
    earlier: (ReturnType<typeof single> | typeof STICK)[],
    last: (ReturnType<typeof single> | typeof STICK)[],
  ) {
    const engine = new BlackjackDartsEngine(config);
    for (const input of earlier) engine.record(input);
    const before = engine.state();
    for (const input of last) engine.record(input);
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.BLACKJACK_DARTS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the visit's total and its hand", () => {
    expect(lastVisitCells([], [single(19), STICK])).toEqual(["19", "19"]);
    expect(
      lastVisitCells([single(19), STICK], [single(20), single(5)]),
    ).toEqual(["25", "Bust"]);
  });
});

describe("REPLAY_PRESENTERS.POKER_DARTS", () => {
  const config = {
    rounds: 3,
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Jo",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const single = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "OUTER_SINGLE" as const,
    locationX: null,
    locationY: null,
  });

  function lastVisitCells(
    earlier: ReturnType<typeof single>[],
    last: ReturnType<typeof single>[],
  ) {
    const engine = new PokerDartsEngine(config);
    for (const input of earlier) engine.record(input);
    const before = engine.state();
    for (const input of last) engine.record(input);
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.POKER_DARTS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the seat's points and its hand, cleared once the round is scored", () => {
    expect(lastVisitCells([], [single(19), single(19), single(4)])).toEqual([
      "0",
      "Flush",
    ]);
    expect(
      lastVisitCells(
        [single(19), single(19), single(4)],
        [single(20), single(5), single(9)],
      ),
    ).toEqual(["1", "—"]);
  });
});

describe("REPLAY_PRESENTERS.INDY_500", () => {
  const config = {
    target: 500 as const,
    pitInterval: 100 as const,
    seats: [
      {
        participantRef: "p1",
        displayName: "You",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: "p2",
        displayName: "Guest",
        sideKey: "B",
        participantTypeKey: "GUEST" as const,
      },
    ],
  };
  const dart = (n: number | null, zone: "TREBLE" | "OUTER_BULL" | "MISS") => ({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });
  const t20 = dart(20, "TREBLE");
  const bull = dart(25, "OUTER_BULL");
  const miss = dart(null, "MISS");

  function lastVisitCells(visits: (typeof t20)[][]) {
    const engine = new Indy500Engine(config);
    for (const visit of visits.slice(0, -1))
      for (const d of visit) engine.record(d);
    const before = engine.state();
    for (const d of visits.at(-1)!) engine.record(d);
    const turn = engine.facts().turns.at(-1)!;
    const cells = REPLAY_PRESENTERS.INDY_500.turn(
      { turn, before, after: engine.state() },
      config,
    );
    return cells.map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the points booked, the result and the running total", () => {
    expect(lastVisitCells([[t20, t20, t20]])).toEqual(["180", "+180", "180"]);
  });

  it("marks a pit stop with the points after it", () => {
    expect(
      lastVisitCells([
        [t20, t20, t20],
        [miss, miss, miss],
        [bull, t20, miss],
      ]),
    ).toEqual(["60", "Pit +60", "240"]);
  });
});

describe("REPLAY_PRESENTERS.CASTLE", () => {
  const config = {
    bricks: 15 as const,
    seatNumbers: [20, 19],
    seats: ["A", "B"].map((sideKey, i) => ({
      participantRef: `p${i + 1}`,
      displayName: sideKey,
      sideKey,
      participantTypeKey: "PLAYER" as const,
    })),
  };
  const dart = (n: number | null, zone: "TREBLE" | "DOUBLE" | "MISS") => ({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });

  it("shows the thrower's bricks, bricks built and bricks removed", () => {
    const engine = new CastleEngine(config);
    for (const d of [
      dart(20, "TREBLE"),
      dart(20, "TREBLE"),
      dart(null, "MISS"),
    ])
      engine.record(d);
    const before = engine.state();
    for (const d of [
      dart(20, "DOUBLE"),
      dart(19, "TREBLE"),
      dart(null, "MISS"),
    ])
      engine.record(d);
    const turn = engine.facts().turns.at(-1)!;
    const cells = REPLAY_PRESENTERS.CASTLE.turn(
      { turn, before, after: engine.state() },
      config,
    );
    expect(
      cells.map((cell) => (cell.kind === "value" ? cell.value : "")),
    ).toEqual(["3", "3", "2"]);
  });
});

describe("REPLAY_PRESENTERS.ENGLISH_CRICKET", () => {
  const config = {
    wickets: 10 as const,
    runThreshold: 40 as const,
    seats: ["A", "B"].map((sideKey, i) => ({
      participantRef: `p${i + 1}`,
      displayName: sideKey,
      sideKey,
      participantTypeKey: "PLAYER" as const,
    })),
  };
  const dart = (n: number | null, zone: "TREBLE" | "INNER_BULL" | "MISS") => ({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });
  const t20 = dart(20, "TREBLE");
  const dbull = dart(25, "INNER_BULL");

  function lastCells(visits: (typeof t20)[][]) {
    const engine = new EnglishCricketEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const d of visit) engine.record(d);
    const before = engine.state();
    for (const d of visits.at(-1)!) engine.record(d);
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.ENGLISH_CRICKET.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the runs a batting visit scored and the wickets a bowling visit took", () => {
    expect(lastCells([[t20, t20, t20]])).toEqual(["180", "+140", "140"]);
    expect(
      lastCells([
        [t20, t20, t20],
        [dbull, dbull, t20],
      ]),
    ).toEqual(["160", "4 wkts", "0"]);
  });
});

describe("REPLAY_PRESENTERS.HARE_AND_HOUNDS", () => {
  const config = {
    hareStart: 20 as const,
    houndStart: 5 as const,
    seats: ["A", "B"].map((sideKey, i) => ({
      participantRef: `p${i + 1}`,
      displayName: sideKey,
      sideKey,
      participantTypeKey: "PLAYER" as const,
    })),
  };
  const dart = (n: number | null, zone: "TREBLE" | "INNER_BULL" | "MISS") => ({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });
  const t20 = dart(20, "TREBLE");

  function lastCells(visits: (typeof t20)[][]) {
    const engine = new HareAndHoundsEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const d of visit) engine.record(d);
    const before = engine.state();
    for (const d of visits.at(-1)!) engine.record(d);
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.HARE_AND_HOUNDS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the steps a visit moved, the number it ends on and the steps taken", () => {
    expect(lastCells([[t20, t20, dart(null, "MISS")]])).toEqual([
      "2",
      "18",
      "2",
    ]);
  });
});

describe("REPLAY_PRESENTERS.FOOTBALL_DARTS", () => {
  const config = {
    goalsToWin: 10 as const,
    seats: ["A", "B"].map((sideKey, i) => ({
      participantRef: `p${i + 1}`,
      displayName: sideKey,
      sideKey,
      participantTypeKey: "PLAYER" as const,
    })),
  };
  const dart = (
    n: number | null,
    zone: "TREBLE" | "INNER_BULL" | "DOUBLE" | "MISS",
  ) => ({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });
  const t20 = dart(20, "TREBLE");

  function lastCells(visits: (typeof t20)[][]) {
    const engine = new FootballDartsEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const d of visit) engine.record(d);
    const before = engine.state();
    for (const d of visits.at(-1)!) engine.record(d);
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.FOOTBALL_DARTS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the goals a visit scored, whether it won the ball and the goal total", () => {
    const bull = dart(25, "INNER_BULL");
    const d20 = dart(20, "DOUBLE");
    expect(lastCells([[bull, d20, d20]])).toEqual(["2", "Won", "2"]);
    expect(lastCells([[t20, t20, t20]])).toEqual(["0", "—", "0"]);
  });
});

describe("REPLAY_PRESENTERS.WARFARE", () => {
  const config = {
    soldiers: 10 as const,
    playerArmy: "TOP" as const,
    seats: ["A", "B"].map((sideKey, i) => ({
      participantRef: `p${i + 1}`,
      displayName: sideKey,
      sideKey,
      participantTypeKey: "PLAYER" as const,
    })),
  };
  const dart = (
    n: number | null,
    zone: "TREBLE" | "INNER_BULL" | "DOUBLE" | "MISS",
  ) => ({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });
  const t20 = dart(20, "TREBLE");

  function lastCells(visits: (typeof t20)[][]) {
    const engine = new WarfareEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const d of visit) engine.record(d);
    const before = engine.state();
    for (const d of visits.at(-1)!) engine.record(d);
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.WARFARE.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows the soldiers a visit took, own soldiers lost and soldiers left", () => {
    const s = (n: number) => ({ ...t20, hitTargetNumber: n });
    expect(lastCells([[s(11), s(20), s(14)]])).toEqual(["2", "1", "9"]);
  });
});

describe("REPLAY_PRESENTERS.GOLD_HUNT", () => {
  const config = {
    rounds: 10,
    target: 181 as const,
    goldPerHit: 3 as const,
    seats: ["A", "B"].map((sideKey, i) => ({
      participantRef: `p${i + 1}`,
      displayName: sideKey,
      sideKey,
      participantTypeKey: "PLAYER" as const,
    })),
  };
  const dart = (n: number, zone: "OUTER_SINGLE" | "TREBLE") => ({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });
  const t20 = dart(20, "TREBLE");
  const s1 = dart(1, "OUTER_SINGLE");

  function lastCells(visits: (typeof t20)[][]) {
    const engine = new GoldHuntEngine(config);
    for (const visit of visits.slice(0, -1))
      for (const d of visit) engine.record(d);
    const before = engine.state();
    for (const d of visits.at(-1)!) engine.record(d);
    const turn = engine.facts().turns.at(-1)!;
    return REPLAY_PRESENTERS.GOLD_HUNT.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
  }

  it("shows 0 for a plain visit with the running score and gold", () => {
    expect(lastCells([[t20, t20, s1]])).toEqual(["0", "121", "0"]);
  });

  it("shows Gold when a visit lands on exactly 181", () => {
    const filler = [s1, s1, s1];
    expect(lastCells([[t20, t20, s1], filler, [t20, t20, s1]])).toEqual([
      "Gold",
      "61",
      "3",
    ]);
  });

  it("shows Wrap when a visit overshoots 181", () => {
    const filler = [s1, s1, s1];
    expect(lastCells([[t20, t20, t20], filler, [t20, s1, s1]])).toEqual([
      "Wrap",
      "61",
      "0",
    ]);
  });
});

describe("REPLAY_PRESENTERS.GOLF_DARTS", () => {
  const config = {
    holes: 9 as const,
    seats: ["A", "B"].map((sideKey, i) => ({
      participantRef: `p${i + 1}`,
      displayName: sideKey,
      sideKey,
      participantTypeKey: "PLAYER" as const,
    })),
  };
  const dart = (n: number, zone: "OUTER_SINGLE" | "DOUBLE") => ({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });
  const STOP = { kind: "STOP" as const };

  it("shows the hole, the strokes its last dart banked and the total", () => {
    const engine = new GolfDartsEngine(config);
    engine.record(dart(1, "DOUBLE"));
    engine.record(STOP);
    engine.record(dart(1, "OUTER_SINGLE"));
    engine.record(STOP);
    const before = engine.state();
    engine.record(dart(2, "OUTER_SINGLE"));
    engine.record(dart(2, "DOUBLE"));
    engine.record(STOP);
    const turn = engine.facts().turns.at(-1)!;
    const cells = REPLAY_PRESENTERS.GOLF_DARTS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
    expect(cells).toEqual(["2", "1", "2"]);
  });

  it("keeps naming holes past the ninth in a round of 18", () => {
    const long = { ...config, holes: 18 as const, innerSingle: 3 as const };
    const engine = new GolfDartsEngine(long);
    for (let hole = 1; hole <= 9; hole += 1)
      for (const zone of ["DOUBLE", "OUTER_SINGLE"] as const) {
        engine.record(dart(hole, zone));
        engine.record(STOP);
      }
    const before = engine.state();
    engine.record(dart(10, "DOUBLE"));
    engine.record(STOP);
    const [hole] = REPLAY_PRESENTERS.GOLF_DARTS.turn(
      { turn: engine.facts().turns.at(-1)!, before, after: engine.state() },
      long,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
    expect(hole).toBe("10");
  });
});

describe("REPLAY_PRESENTERS.BOWLING_DARTS", () => {
  const config = {
    alleyNumber: 17,
    seats: ["A", "B"].map((sideKey, i) => ({
      participantRef: `p${i + 1}`,
      displayName: sideKey,
      sideKey,
      participantTypeKey: "PLAYER" as const,
    })),
  };
  const at = (zone: "TREBLE" | "OUTER_SINGLE" | "INNER_SINGLE") => {
    const point = zoneCentroid(17, zone)!;
    return {
      hitTargetNumber: 17,
      hitZoneKey: zone,
      locationX: point.x,
      locationY: point.y,
    };
  };

  it("shows the frame, its marks and the running total", () => {
    const engine = new BowlingDartsEngine(config);
    engine.record(at("TREBLE"));
    engine.record(at("TREBLE"));
    const before = engine.state();
    engine.record(at("OUTER_SINGLE"));
    engine.record(at("INNER_SINGLE"));
    const turn = engine.facts().turns.at(-1)!;
    const cells = REPLAY_PRESENTERS.BOWLING_DARTS.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
    expect(cells).toEqual(["2", "3 /", "30"]);
  });
});

describe("REPLAY_PRESENTERS.DOLF", () => {
  const config = {
    holes: 20 as const,
    seats: ["A", "B"].map((sideKey, i) => ({
      participantRef: `p${i + 1}`,
      displayName: sideKey,
      sideKey,
      participantTypeKey: "PLAYER" as const,
    })),
  };
  const dart = (n: number, zone: DartZoneKey) => ({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });

  it("shows the hole, its score and the total against par", () => {
    const engine = new DolfEngine(config);
    for (let i = 0; i < 6; i += 1) engine.record(dart(1, "OUTER_SINGLE"));
    const before = engine.state();
    engine.record(dart(2, "TREBLE"));
    engine.record(dart(2, "DOUBLE"));
    engine.record(dart(5, "OUTER_SINGLE"));
    const turn = engine.facts().turns.at(-1)!;
    const cells = REPLAY_PRESENTERS.DOLF.turn(
      { turn, before, after: engine.state() },
      config,
    ).map((cell) => (cell.kind === "value" ? cell.value : ""));
    expect(cells).toEqual(["2", "-2", "-2"]);
  });
});
