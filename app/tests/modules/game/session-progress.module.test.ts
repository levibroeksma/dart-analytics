import { describe, it, expect } from "vitest";
import {
  EMPTY_FACTS,
  summarizeProgress,
} from "@modules/game/session-progress.module";
import { fiveOhOneEngineFactory } from "@modules/game/five-oh-one.engine.module";
import {
  oneTwentyOneEngineFactory,
  oneTwentyOneV2EngineFactory,
  oneTwentyOneV3EngineFactory,
} from "@modules/game/one-twenty-one.engine.module";
import {
  cricketEngineFactory,
  cricketV3EngineFactory,
} from "@modules/game/cricket.engine.module";
import {
  tacticsEngineFactory,
  tacticsV3EngineFactory,
} from "@modules/game/tactics.engine.module";
import { mickeyMouseEngineFactory } from "@modules/game/mickey-mouse.engine.module";
import {
  aceEngineFactory,
  aceTargetFor,
} from "@modules/game/ace.engine.module";
import { bull500EngineFactory } from "@modules/game/bull-500.engine.module";
import { fivesEngineFactory } from "@modules/game/fives.engine.module";
import { gotchaEngineFactory } from "@modules/game/gotcha.engine.module";
import { oversEngineFactory } from "@modules/game/overs.engine.module";
import { knockoutEngineFactory } from "@modules/game/knockout.engine.module";
import { highAndLowEngineFactory } from "@modules/game/high-and-low.engine.module";
import { shootOutEngineFactory } from "@modules/game/shoot-out.engine.module";
import { scramEngineFactory } from "@modules/game/scram.engine.module";
import { steeplechaseEngineFactory } from "@modules/game/steeplechase.engine.module";
import { mulliganEngineFactory } from "@modules/game/mulligan.engine.module";
import { bingoDartsEngineFactory } from "@modules/game/bingo-darts.engine.module";
import { shoveHapennyEngineFactory } from "@modules/game/shove-hapenny.engine.module";
import { noughtsAndCrossesEngineFactory } from "@modules/game/noughts-and-crosses.engine.module";
import { bowlsDartsEngineFactory } from "@modules/game/bowls-darts.engine.module";
import { lawnDartsEngineFactory } from "@modules/game/lawn-darts.engine.module";
import { snookerDartsEngineFactory } from "@modules/game/snooker-darts.engine.module";
import { battleshipDartsEngineFactory } from "@modules/game/battleship-darts.engine.module";
import { neighboursEngineFactory } from "@modules/game/neighbours.engine.module";
import { tennisDartsEngineFactory } from "@modules/game/tennis-darts.engine.module";
import { acesEngineFactory } from "@modules/game/aces.engine.module";
import { blackjackDartsEngineFactory } from "@modules/game/blackjack-darts.engine.module";
import { pokerDartsEngineFactory } from "@modules/game/poker-darts.engine.module";
import { indy500EngineFactory } from "@modules/game/indy-500.engine.module";
import { castleEngineFactory } from "@modules/game/castle.engine.module";
import { englishCricketEngineFactory } from "@modules/game/english-cricket.engine.module";
import { hareAndHoundsEngineFactory } from "@modules/game/hare-and-hounds.engine.module";
import { footballDartsEngineFactory } from "@modules/game/football-darts.engine.module";
import { warfareEngineFactory } from "@modules/game/warfare.engine.module";
import { goldHuntEngineFactory } from "@modules/game/gold-hunt.engine.module";
import { golfDartsEngineFactory } from "@modules/game/golf-darts.engine.module";
import { bowlingDartsEngineFactory } from "@modules/game/bowling-darts.engine.module";
import { dolfEngineFactory } from "@modules/game/dolf.engine.module";
import { killerEngineFactory } from "@modules/game/killer.engine.module";
import { followTheLeaderEngineFactory } from "@modules/game/follow-the-leader.engine.module";
import { prisonerEngineFactory } from "@modules/game/prisoner.engine.module";
import {
  baseballEngineFactory,
  baseballV2EngineFactory,
} from "@modules/game/baseball.engine.module";
import {
  scoreTrainingEngineFactory,
  scoreTrainingV2EngineFactory,
} from "@modules/game/score-training.engine.module";
import { singlesTrainingEngineFactory } from "@modules/game/singles-training.engine.module";
import { doublesTrainingEngineFactory } from "@modules/game/doubles-training.engine.module";
import { bobs27EngineFactory } from "@modules/game/bobs27.engine.module";
import { tuodEngineFactory } from "@modules/game/tuod.engine.module";
import {
  shanghaiEngineFactory,
  shanghaiV3EngineFactory,
  shanghaiV4EngineFactory,
} from "@modules/game/shanghai.engine.module";
import {
  aroundTheClockEngineFactory,
  aroundTheClockV2EngineFactory,
  aroundTheClockV3EngineFactory,
} from "@modules/game/around-the-clock.engine.module";
import { zoneCentroid } from "@lib/game/board/board-geometry.module";
import type { DartObservation, EngineFacts } from "@modules/types";
import type {
  AroundTheClockV2Snapshot,
  FiveOhOneSnapshot,
  PrisonerSnapshot,
  SeatFact,
  Seated,
} from "@lib/types";

const YOU: SeatFact = {
  participantRef: "you",
  displayName: "You",
  sideKey: "A",
  participantTypeKey: "PLAYER",
};

const DARTBOT: SeatFact = {
  participantRef: "bot",
  displayName: "Dartbot",
  sideKey: "B",
  participantTypeKey: "DARTBOT",
  dartbot: { level: 5, seed: 1, levelSource: "MANUAL" },
};

const DUO = [YOU, DARTBOT];

const ORDER = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
];

const MISS: DartObservation = {
  hitTargetNumber: null,
  hitZoneKey: "MISS",
  locationX: null,
  locationY: null,
};

function single(number: number): DartObservation {
  return {
    hitTargetNumber: number,
    hitZoneKey: "SINGLE",
    locationX: null,
    locationY: null,
  };
}

const fiveOhOneConfig: Seated<FiveOhOneSnapshot> = {
  startingScore: 501,
  legsToWin: 3,
  checkIn: "STRAIGHT_IN",
  checkOut: "DOUBLE_OUT",
  maxDartsPerTurn: 3,
  maxVisitScore: 180,
  seats: DUO,
};

const scoreTrainingConfig = {
  durationType: "ROUNDS" as const,
  durationValue: 10,
  maxDartsPerTurn: 3,
  maxVisitScore: 180,
  seats: DUO,
};

const singlesConfig = {
  orderMode: "LOW_TO_HIGH" as const,
  targetOrder: ORDER,
  difficulty: "EASY" as const,
  pointsSingle: 1,
  pointsDouble: 2,
  pointsTreble: 3,
  seats: DUO,
};

const doublesConfig = {
  mode: "EASY" as const,
  orderMode: "HIGH_TO_LOW" as const,
  targetOrder: [...ORDER.slice(0, 20).reverse(), 25],
  seats: DUO,
};

const bobs27Config = {
  startScore: 27,
  bullHitValue: 50,
  missPenaltyMultiplier: 1,
  seats: DUO,
};

const tuodConfig = {
  startingTarget: 41,
  finishBonus: 10,
  missPenalty: 1,
  durationType: "ROUNDS" as const,
  durationValue: 10,
  maxDartsPerTurn: 3,
  seats: DUO,
};

const clockV2Config: Seated<AroundTheClockV2Snapshot> = {
  pathDirection: "HIGH_TO_LOW",
  oddsFirst: false,
  segmentRule: "ANY",
  difficulty: "EASY",
  durationType: "UNTIMED",
  durationValue: null,
  seats: DUO,
};

/** Records `inputs` in order on a fresh engine and returns its fact log. */
function factsAfter<TConfig, TInput>(
  factory: {
    create(config: TConfig): {
      record(input: TInput): unknown;
      facts(): EngineFacts;
    };
  },
  config: TConfig,
  inputs: readonly TInput[],
): EngineFacts {
  const engine = factory.create(config);
  for (const input of inputs) engine.record(input);
  return engine.facts();
}

describe("summarizeProgress — guards", () => {
  it("returns null for an unknown ruleset", () => {
    expect(summarizeProgress("NOPE_V1", {}, EMPTY_FACTS)).toBeNull();
  });

  it("returns null for a malformed config instead of throwing", () => {
    expect(summarizeProgress("501_V1", { seats: "x" }, EMPTY_FACTS)).toBeNull();
  });

  it("returns null for a null config", () => {
    expect(summarizeProgress("501_V1", null, EMPTY_FACTS)).toBeNull();
  });

  it("returns null when the fold throws on facts naming an unknown seat", () => {
    const facts = factsAfter(fiveOhOneEngineFactory, fiveOhOneConfig, [
      { scoreAttempted: 60 },
    ]);
    expect(
      summarizeProgress(
        "501_V1",
        { ...fiveOhOneConfig, seats: [{ ...YOU, participantRef: "other" }] },
        facts,
      ),
    ).toBeNull();
  });

  it("EMPTY_FACTS has no stages and no turns", () => {
    expect(EMPTY_FACTS).toEqual({ stages: [], turns: [] });
  });
});

describe("summarizeProgress — 501_V2", () => {
  it("reads a V2 first-to-N leg race like the V1 summary", () => {
    const v2Config = {
      startingScore: 501,
      checkIn: "STRAIGHT_IN",
      checkOut: "DOUBLE_OUT",
      maxDartsPerTurn: 3,
      maxVisitScore: 180,
      legs: { mode: "FIRST_TO", count: 3 },
      sets: null,
      winByTwo: null,
      seats: DUO,
    };
    expect(summarizeProgress("501_V2", v2Config, EMPTY_FACTS)).toEqual({
      detail: "vs Dartbot · Leg 1 · First to 3 · 0–0",
      big: { value: "501", label: "TO GO" },
    });
  });
});

describe("summarizeProgress — 501_V3", () => {
  const v3Config = {
    startingScore: 501,
    checkIn: "DOUBLE_IN",
    checkOut: "MASTER_OUT",
    maxDartsPerTurn: 3,
    maxVisitScore: 180,
    durationType: "MATCH",
    durationValue: null,
    legs: { mode: "FIRST_TO", count: 3 },
    sets: null,
    winByTwo: null,
    seats: DUO,
  };

  it("reads match play like V2", () => {
    expect(summarizeProgress("501_V3", v3Config, EMPTY_FACTS)?.detail).toBe(
      "vs Dartbot · Leg 1 · First to 3 · 0–0",
    );
  });

  it("names the clock instead of a race in Speed 501", () => {
    const speed = {
      ...v3Config,
      durationType: "MINUTES",
      durationValue: 10,
      legs: null,
      seats: DUO.slice(0, 1),
    };
    expect(summarizeProgress("501_V3", speed, EMPTY_FACTS)?.detail).toBe(
      "Leg 1 · 10 min",
    );
  });
});

describe("summarizeProgress — 501_V2 sets", () => {
  const setsConfig = {
    startingScore: 501,
    checkIn: "STRAIGHT_IN",
    checkOut: "DOUBLE_OUT",
    maxDartsPerTurn: 3,
    maxVisitScore: 180,
    legs: { mode: "FIRST_TO", count: 1 },
    sets: { mode: "BEST_OF", count: 3 },
    winByTwo: null,
    seats: DUO,
  };

  it("reads Set k · Leg n · Best of S sets and the set tally", () => {
    const facts: EngineFacts = {
      stages: [
        {
          clientKey: "set-1",
          stageTypeKey: "SET",
          parentClientKey: null,
          sequence: 1,
        },
        {
          clientKey: "set-1-leg-1",
          stageTypeKey: "LEG",
          parentClientKey: "set-1",
          sequence: 1,
        },
      ],
      turns: [],
    } as unknown as EngineFacts;
    expect(summarizeProgress("501_V2", setsConfig, facts)?.detail).toBe(
      "vs Dartbot · Set 1 · Leg 1 · Best of 3 sets · 0–0",
    );
  });

  it("reads a best-of leg race by its label, not its win target", () => {
    const config = {
      ...setsConfig,
      legs: { mode: "BEST_OF", count: 5 },
      sets: null,
    };
    expect(summarizeProgress("501_V2", config, EMPTY_FACTS)?.detail).toBe(
      "vs Dartbot · Leg 1 · Best of 5 · 0–0",
    );
  });
});

describe("summarizeProgress — 501_V1", () => {
  it("501 with empty facts against Dartbot", () => {
    expect(summarizeProgress("501_V1", fiveOhOneConfig, EMPTY_FACTS)).toEqual({
      detail: "vs Dartbot · Leg 1 · First to 3 · 0–0",
      big: { value: "501", label: "TO GO" },
    });
  });

  it("reads the player's remaining score after a couple of visits", () => {
    const facts = factsAfter(fiveOhOneEngineFactory, fiveOhOneConfig, [
      { scoreAttempted: 60 },
      { scoreAttempted: 45 },
    ]);
    expect(summarizeProgress("501_V1", fiveOhOneConfig, facts)).toEqual({
      detail: "vs Dartbot · Leg 1 · First to 3 · 0–0",
      big: { value: "441", label: "TO GO" },
    });
  });

  it("counts a won leg and the leg it opens", () => {
    const facts = factsAfter(fiveOhOneEngineFactory, fiveOhOneConfig, [
      { scoreAttempted: 180 },
      { scoreAttempted: 0 },
      { scoreAttempted: 180 },
      { scoreAttempted: 0 },
      { scoreAttempted: 141, finishedOnDouble: true },
    ]);
    expect(summarizeProgress("501_V1", fiveOhOneConfig, facts)).toEqual({
      detail: "vs Dartbot · Leg 2 · First to 3 · 1–0",
      big: { value: "501", label: "TO GO" },
    });
  });

  it("never lists a teammate after vs", () => {
    const teammate: SeatFact = {
      participantRef: "sam",
      displayName: "Sam",
      sideKey: "A",
      participantTypeKey: "GUEST",
    };
    const secondBot: SeatFact = {
      ...DARTBOT,
      participantRef: "bot-2",
      displayName: "Dartbot 2",
    };
    expect(
      summarizeProgress(
        "501_V1",
        { ...fiveOhOneConfig, seats: [YOU, DARTBOT, teammate, secondBot] },
        EMPTY_FACTS,
      ),
    ).toEqual({
      detail: "vs Dartbot & Dartbot 2 · Leg 1 · First to 3 · 0–0",
      big: { value: "501", label: "TO GO" },
    });
  });

  it("drops the opponents and the score when playing solo", () => {
    expect(
      summarizeProgress(
        "501_V1",
        { ...fiveOhOneConfig, seats: [YOU] },
        EMPTY_FACTS,
      ),
    ).toEqual({
      detail: "Leg 1 · First to 3",
      big: { value: "501", label: "TO GO" },
    });
  });
});

describe("summarizeProgress — 121", () => {
  it("121_V1 has no budget, so the attempt stands alone", () => {
    expect(summarizeProgress("121_V1", { seats: DUO }, EMPTY_FACTS)).toEqual({
      detail: "Attempt 1",
      big: { value: "121", label: "TARGET" },
    });
  });

  it("121_V1 stays on the open attempt after a visit each", () => {
    const facts = factsAfter(oneTwentyOneEngineFactory, { seats: DUO }, [
      { scoreAttempted: 60 },
      { scoreAttempted: 45 },
    ]);
    expect(summarizeProgress("121_V1", { seats: DUO }, facts)).toEqual({
      detail: "Attempt 1",
      big: { value: "121", label: "TARGET" },
    });
  });

  it("121_V1 advances the attempt once three visits close it", () => {
    const solo = { seats: [YOU] };
    const facts = factsAfter(oneTwentyOneEngineFactory, solo, [
      { scoreAttempted: 0 },
      { scoreAttempted: 0 },
      { scoreAttempted: 0 },
    ]);
    expect(summarizeProgress("121_V1", solo, facts)?.detail).toBe("Attempt 2");
  });

  it("121_V2 under a ROUNDS budget reads Attempt n of m", () => {
    const config = {
      durationType: "ROUNDS" as const,
      durationValue: 10,
      seats: DUO,
    };
    expect(summarizeProgress("121_V2", config, EMPTY_FACTS)).toEqual({
      detail: "Attempt 1 of 10",
      big: { value: "121", label: "TARGET" },
    });
    const facts = factsAfter(oneTwentyOneV2EngineFactory, config, [
      { scoreAttempted: 60 },
    ]);
    expect(summarizeProgress("121_V2", config, facts)?.detail).toBe(
      "Attempt 1 of 10",
    );
  });

  it("121_V3 counts an attempt per spent budget and shows the fail rule's target", () => {
    const config = {
      durationType: "TARGET" as const,
      durationValue: undefined,
      dartBudget: 3 as const,
      failRule: "EXTREME" as const,
      safehouse: false,
      seats: [YOU],
    };
    const facts = factsAfter(oneTwentyOneV3EngineFactory, config, [
      { scoreAttempted: 121, finishedOnDouble: true },
      { scoreAttempted: 0 },
    ]);
    expect(summarizeProgress("121_V3", config, facts)).toEqual({
      detail: "Attempt 3",
      big: { value: "121", label: "TARGET" },
    });
  });
});

describe("summarizeProgress — CRICKET_V1 / TACTICS_V1", () => {
  it("CRICKET_V1 counts the darts thrown", () => {
    const config = { seats: [YOU] };
    expect(summarizeProgress("CRICKET_V1", config, EMPTY_FACTS)).toEqual({
      detail: "Solo · 7 objectives",
      big: { value: "0", label: "DARTS" },
    });
    const facts = factsAfter(cricketEngineFactory, config, [single(20), MISS]);
    expect(summarizeProgress("CRICKET_V1", config, facts)).toEqual({
      detail: "Solo · 7 objectives",
      big: { value: "2", label: "DARTS" },
    });
  });

  it("TACTICS_V1 counts the darts thrown", () => {
    const config = { seats: [YOU] };
    expect(summarizeProgress("TACTICS_V1", config, EMPTY_FACTS)).toEqual({
      detail: "Solo · 9 objectives",
      big: { value: "0", label: "DARTS" },
    });
    const facts = factsAfter(tacticsEngineFactory, config, [
      single(20),
      single(19),
      MISS,
    ]);
    expect(summarizeProgress("TACTICS_V1", config, facts)).toEqual({
      detail: "Solo · 9 objectives",
      big: { value: "3", label: "DARTS" },
    });
  });
});

describe("summarizeProgress — CRICKET_V2", () => {
  it("reads 1v1 with two seats and Solo with one", () => {
    const two = {
      seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
    };
    expect(summarizeProgress("CRICKET_V2", two, EMPTY_FACTS)?.detail).toBe(
      "1v1 · 7 objectives",
    );
    expect(
      summarizeProgress("CRICKET_V2", { seats: [YOU] }, EMPTY_FACTS)?.detail,
    ).toBe("Solo · 7 objectives");
  });
});

describe("summarizeProgress — CRICKET_V3", () => {
  it("reads a run against the clock from its own facts", () => {
    const config = {
      seats: [YOU],
      durationType: "MINUTES" as const,
      durationValue: 10,
    };
    const facts = factsAfter(cricketV3EngineFactory, config, [
      single(20),
      MISS,
    ]);
    expect(summarizeProgress("CRICKET_V3", config, facts)).toEqual({
      detail: "Solo · 7 objectives",
      big: { value: "2", label: "DARTS" },
    });
  });
});

describe("summarizeProgress — MICKEY_MOUSE_V1", () => {
  it("counts the darts thrown over twelve objectives", () => {
    const config = { seats: [YOU] };
    expect(summarizeProgress("MICKEY_MOUSE_V1", config, EMPTY_FACTS)).toEqual({
      detail: "Solo · 12 objectives",
      big: { value: "0", label: "DARTS" },
    });
    const facts = factsAfter(mickeyMouseEngineFactory, config, [
      single(20),
      MISS,
    ]);
    expect(summarizeProgress("MICKEY_MOUSE_V1", config, facts)).toEqual({
      detail: "Solo · 12 objectives",
      big: { value: "2", label: "DARTS" },
    });
  });
});

describe("summarizeProgress — TACTICS_V2", () => {
  it("reads 1v1 with two seats and Solo with one", () => {
    const two = {
      seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
    };
    expect(summarizeProgress("TACTICS_V2", two, EMPTY_FACTS)?.detail).toBe(
      "1v1 · 9 objectives",
    );
    expect(
      summarizeProgress("TACTICS_V2", { seats: [YOU] }, EMPTY_FACTS)?.detail,
    ).toBe("Solo · 9 objectives");
  });
});

describe("summarizeProgress — TACTICS_V3", () => {
  it("reads a run against the clock from its own facts", () => {
    const config = {
      seats: [YOU],
      durationType: "MINUTES" as const,
      durationValue: 10,
    };
    const facts = factsAfter(tacticsV3EngineFactory, config, [
      single(20),
      MISS,
    ]);
    expect(summarizeProgress("TACTICS_V3", config, facts)).toEqual({
      detail: "Solo · 9 objectives",
      big: { value: "2", label: "DARTS" },
    });
  });
});

describe("summarizeProgress — SCORE_TRAINING_V1", () => {
  it("reads Round n of m and the active seat's points", () => {
    expect(
      summarizeProgress("SCORE_TRAINING_V1", scoreTrainingConfig, EMPTY_FACTS),
    ).toEqual({
      detail: "Round 1 of 10",
      big: { value: "0", label: "POINTS" },
    });
    const facts = factsAfter(
      scoreTrainingEngineFactory,
      scoreTrainingConfig,
      [60, 45],
    );
    expect(
      summarizeProgress("SCORE_TRAINING_V1", scoreTrainingConfig, facts),
    ).toEqual({
      detail: "Round 2 of 10",
      big: { value: "60", label: "POINTS" },
    });
  });

  it("drops the budget under MINUTES", () => {
    expect(
      summarizeProgress(
        "SCORE_TRAINING_V1",
        { ...scoreTrainingConfig, durationType: "MINUTES", durationValue: 5 },
        EMPTY_FACTS,
      )?.detail,
    ).toBe("Round 1");
  });
});

describe("summarizeProgress — SCORE_TRAINING_V2", () => {
  it("reads game points, not the board total", () => {
    const config = {
      ...scoreTrainingConfig,
      variant: "UP_DOWN" as const,
      targetScore: null,
    };
    const facts = factsAfter(
      scoreTrainingV2EngineFactory,
      config,
      [60, 45, 20, 5],
    );
    expect(summarizeProgress("SCORE_TRAINING_V2", config, facts)).toEqual({
      detail: "Round 3 of 10",
      big: { value: "40", label: "POINTS" },
    });
  });
});

describe("summarizeProgress — SINGLES / DOUBLES_TRAINING", () => {
  it("SINGLES_V1 reads the order mode and the active target", () => {
    expect(summarizeProgress("SINGLES_V1", singlesConfig, EMPTY_FACTS)).toEqual(
      {
        detail: "Low → High",
        big: { value: "1", label: "TARGET" },
      },
    );
    const facts = factsAfter(singlesTrainingEngineFactory, singlesConfig, [
      single(1),
      MISS,
      MISS,
      MISS,
      MISS,
      MISS,
    ]);
    expect(summarizeProgress("SINGLES_V1", singlesConfig, facts)).toEqual({
      detail: "Low → High",
      big: { value: "2", label: "TARGET" },
    });
  });

  it("SINGLES_V2 and SINGLES_V3 share the V1 summary", () => {
    const random = { ...singlesConfig, orderMode: "RANDOM" as const };
    expect(summarizeProgress("SINGLES_V2", random, EMPTY_FACTS)?.detail).toBe(
      "Random",
    );
    expect(
      summarizeProgress(
        "SINGLES_V3",
        { ...singlesConfig, scoringMode: "STANDARD" },
        EMPTY_FACTS,
      ),
    ).toEqual({ detail: "Low → High", big: { value: "1", label: "TARGET" } });
  });

  it("SINGLES_V4 shares the summary on its 20-number path", () => {
    const numbersOnly = {
      ...singlesConfig,
      orderMode: "HIGH_TO_LOW" as const,
      targetSet: "NUMBERS_ONLY" as const,
      targetOrder: Array.from({ length: 20 }, (_, i) => 20 - i),
      scoringMode: "ONE_EIGHTY" as const,
    };
    expect(summarizeProgress("SINGLES_V4", numbersOnly, EMPTY_FACTS)).toEqual({
      detail: "High → Low",
      big: { value: "20", label: "TARGET" },
    });
  });

  it("SINGLES_V5 shares the summary", () => {
    const timed = {
      ...singlesConfig,
      durationType: "MINUTES" as const,
      durationValue: 10,
    };
    expect(summarizeProgress("SINGLES_V5", timed, EMPTY_FACTS)).toEqual({
      detail: "Low → High",
      big: { value: "1", label: "TARGET" },
    });
  });

  it("leaves the detail blank for an order mode it does not know", () => {
    expect(
      summarizeProgress(
        "DOUBLES_TRAINING_V1",
        { ...doublesConfig, orderMode: "SPIRAL" },
        EMPTY_FACTS,
      ),
    ).toEqual({ detail: "", big: { value: "D20", label: "TARGET" } });
  });

  it("DOUBLES_TRAINING_V1 labels the target as a double", () => {
    expect(
      summarizeProgress("DOUBLES_TRAINING_V1", doublesConfig, EMPTY_FACTS),
    ).toEqual({
      detail: "High → Low",
      big: { value: "D20", label: "TARGET" },
    });
    const facts = factsAfter(doublesTrainingEngineFactory, doublesConfig, [
      MISS,
      MISS,
      MISS,
      MISS,
      MISS,
      MISS,
    ]);
    expect(
      summarizeProgress("DOUBLES_TRAINING_V1", doublesConfig, facts),
    ).toEqual({
      detail: "High → Low",
      big: { value: "D19", label: "TARGET" },
    });
  });
});

describe("summarizeProgress — BOBS27_V1", () => {
  it("reads Double n of 21 and the active seat's score", () => {
    expect(summarizeProgress("BOBS27_V1", bobs27Config, EMPTY_FACTS)).toEqual({
      detail: "Double 1 of 21",
      big: { value: "27", label: "POINTS" },
    });
    const facts = factsAfter(bobs27EngineFactory, bobs27Config, [
      MISS,
      MISS,
      MISS,
      MISS,
      MISS,
      MISS,
    ]);
    expect(summarizeProgress("BOBS27_V1", bobs27Config, facts)).toEqual({
      detail: "Double 2 of 21",
      big: { value: "25", label: "POINTS" },
    });
  });
});

describe("summarizeProgress — TUOD_V1", () => {
  it("reads Attempt n of m and the active seat's target", () => {
    expect(summarizeProgress("TUOD_V1", tuodConfig, EMPTY_FACTS)).toEqual({
      detail: "Attempt 1 of 10",
      big: { value: "41", label: "TARGET" },
    });
    const facts = factsAfter(tuodEngineFactory, tuodConfig, [
      { checkedOut: false },
      { checkedOut: false },
    ]);
    expect(summarizeProgress("TUOD_V1", tuodConfig, facts)).toEqual({
      detail: "Attempt 2 of 10",
      big: { value: "40", label: "TARGET" },
    });
  });
});

describe("summarizeProgress — SHANGHAI", () => {
  it("SHANGHAI_V1 reads Round n of 20 and the round's number", () => {
    const config = { seats: DUO };
    expect(summarizeProgress("SHANGHAI_V1", config, EMPTY_FACTS)).toEqual({
      detail: "Round 1 of 20",
      big: { value: "1", label: "TARGET" },
    });
    const facts = factsAfter(shanghaiEngineFactory, config, [
      single(1),
      MISS,
      MISS,
      MISS,
      MISS,
      MISS,
    ]);
    expect(summarizeProgress("SHANGHAI_V1", config, facts)).toEqual({
      detail: "Round 2 of 20",
      big: { value: "2", label: "TARGET" },
    });
  });

  it("SHANGHAI_V3 reads the round within its range and the range's own number", () => {
    const config = {
      seats: DUO,
      difficulty: "NORMAL" as const,
      rangeStart: 13,
      rangeEnd: 20,
      instantWin: true,
    };
    expect(summarizeProgress("SHANGHAI_V3", config, EMPTY_FACTS)).toEqual({
      detail: "Round 1 of 8",
      big: { value: "13", label: "TARGET" },
    });
    const facts = factsAfter(
      shanghaiV3EngineFactory,
      config,
      Array<typeof MISS>(12).fill(MISS),
    );
    expect(summarizeProgress("SHANGHAI_V3", config, facts)).toEqual({
      detail: "Round 3 of 8",
      big: { value: "15", label: "TARGET" },
    });
  });

  it("SHANGHAI_V4 names the run of a timed game", () => {
    const config = {
      seats: DUO.slice(0, 1),
      difficulty: "NORMAL" as const,
      rangeStart: 19,
      rangeEnd: 20,
      instantWin: false,
      durationType: "MINUTES" as const,
      durationValue: 10,
    };
    const facts = factsAfter(
      shanghaiV4EngineFactory,
      config,
      Array<typeof MISS>(9).fill(MISS),
    );
    expect(summarizeProgress("SHANGHAI_V4", config, facts)).toEqual({
      detail: "Run 2 · Round 2 of 2",
      big: { value: "20", label: "TARGET" },
    });
  });

  it("SHANGHAI_V2 shares the summary", () => {
    expect(
      summarizeProgress(
        "SHANGHAI_V2",
        { difficulty: "HARD", seats: DUO },
        EMPTY_FACTS,
      )?.detail,
    ).toBe("Round 1 of 20");
  });
});

describe("summarizeProgress — AROUND_THE_CLOCK", () => {
  it("AROUND_THE_CLOCK_V3 detail names the lives left", () => {
    const config = {
      ...clockV2Config,
      seats: [clockV2Config.seats[0]!],
      lives: 3 as const,
    };
    const facts = factsAfter(aroundTheClockV3EngineFactory, config, [
      MISS,
      MISS,
      MISS,
    ]);
    expect(
      summarizeProgress("AROUND_THE_CLOCK_V3", config, facts)?.detail,
    ).toBe("Lap 1 · 20 → 1 · 2 lives");
  });

  it("AROUND_THE_CLOCK_V3 1v1 reads the active seat's own lives", () => {
    const config = { ...clockV2Config, lives: 3 as const };
    const facts = factsAfter(aroundTheClockV3EngineFactory, config, [
      MISS,
      MISS,
      MISS,
    ]);
    expect(
      summarizeProgress("AROUND_THE_CLOCK_V3", config, facts)?.detail,
    ).toBe("Lap 1 · 20 → 1 · 3 lives");
  });

  it("AROUND_THE_CLOCK_V3 summarises like V2 on the configured path", () => {
    const config = { ...clockV2Config, lives: 3 as const };
    expect(
      summarizeProgress("AROUND_THE_CLOCK_V3", config, EMPTY_FACTS),
    ).toEqual({
      detail: "Lap 1 · 20 → 1 · 3 lives",
      big: { value: "20", label: "TARGET" },
    });
  });

  it.each([
    ["clock", {}, "Lap 1 · 20 → 1", "20"],
    ["trebles", { segmentRule: "TREBLES" }, "Lap 1 · T20 → T1", "T20"],
    [
      "dragon",
      { variant: "CHASE_THE_DRAGON" },
      "Chase the Dragon · T10 → T20",
      "T10",
    ],
    [
      "bed",
      { variant: "THREE_IN_A_BED", bedRule: "WEDGE" },
      "Three in a Bed · 1 → 20",
      "1",
    ],
    [
      "rally",
      {
        variant: "CAR_RALLY",
        course: [7, 8, 9, 10, 11].map((number) => ({ number, hits: 1 })),
      },
      "Car Rally · Segment 1 of 5",
      "7",
    ],
  ] as const)("AROUND_THE_CLOCK_V5 %s", (_, over, detail, value) => {
    const config = {
      variant: "CLOCK",
      ...clockV2Config,
      onFail: "STEP_BACK",
      lives: null,
      bedRule: null,
      course: null,
      ...over,
    } as never;
    expect(
      summarizeProgress("AROUND_THE_CLOCK_V5", config, EMPTY_FACTS),
    ).toEqual({ detail, big: { value, label: "TARGET" } });
  });

  it("AROUND_THE_CLOCK_V1 reads the lap and the 1 → 20 path", () => {
    expect(
      summarizeProgress("AROUND_THE_CLOCK_V1", { seats: DUO }, EMPTY_FACTS),
    ).toEqual({
      detail: "Lap 1 · 1 → 20",
      big: { value: "1", label: "TARGET" },
    });
  });

  it("AROUND_THE_CLOCK_V2 follows the configured path", () => {
    expect(
      summarizeProgress("AROUND_THE_CLOCK_V2", clockV2Config, EMPTY_FACTS),
    ).toEqual({
      detail: "Lap 1 · 20 → 1",
      big: { value: "20", label: "TARGET" },
    });
    const facts = factsAfter(aroundTheClockV2EngineFactory, clockV2Config, [
      single(20),
      MISS,
      MISS,
      MISS,
      MISS,
      MISS,
    ]);
    expect(
      summarizeProgress("AROUND_THE_CLOCK_V2", clockV2Config, facts),
    ).toEqual({
      detail: "Lap 1 · 20 → 1",
      big: { value: "19", label: "TARGET" },
    });
  });
});

describe("summarizeProgress — the end of a path", () => {
  it("a finished Around the Clock seat stays on BULL", () => {
    const solo = { seats: [YOU] };
    const facts = factsAfter(aroundTheClockEngineFactory, solo, [
      ...ORDER.slice(0, 20).map(single),
      { ...single(25), hitZoneKey: "OUTER_BULL" as const },
    ]);
    expect(summarizeProgress("AROUND_THE_CLOCK_V1", solo, facts)).toEqual({
      detail: "Lap 1 · 1 → 20",
      big: { value: "BULL", label: "TARGET" },
    });
  });

  it("a finished Doubles Training seat stays on BULL", () => {
    const solo = { ...doublesConfig, seats: [YOU] };
    const hits = solo.targetOrder.map((number): DartObservation =>
      number === 25
        ? { ...single(25), hitZoneKey: "INNER_BULL" }
        : { ...single(number), hitZoneKey: "DOUBLE" },
    );
    const facts = factsAfter(doublesTrainingEngineFactory, solo, hits);
    expect(summarizeProgress("DOUBLES_TRAINING_V1", solo, facts)?.big).toEqual({
      value: "BULL",
      label: "TARGET",
    });
  });

  it("reads big as null when the seat's index is past its path", () => {
    expect(
      summarizeProgress(
        "SINGLES_V1",
        { ...singlesConfig, targetOrder: [] },
        EMPTY_FACTS,
      ),
    ).toEqual({ detail: "Low → High", big: null });
  });
});

describe("summarizeProgress — BASEBALL_V1", () => {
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

  it("reads inning 1 and no runs before a dart", () => {
    expect(summarizeProgress("BASEBALL_V1", config, EMPTY_FACTS)).toEqual({
      detail: "Inning 1 of 9",
      big: { value: "0", label: "RUNS" },
    });
  });

  it("reads the next inning and the runs after a visit", () => {
    const treble = {
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE" as const,
      locationX: null,
      locationY: null,
    };
    const facts = factsAfter(baseballEngineFactory, config, [
      treble,
      treble,
      treble,
    ]);
    expect(summarizeProgress("BASEBALL_V1", config, facts)).toEqual({
      detail: "Inning 2 of 9",
      big: { value: "9", label: "RUNS" },
    });
  });
});

describe("summarizeProgress — BASEBALL_V2", () => {
  it("reads the game, its inning and its own runs", () => {
    const config = {
      durationType: "MINUTES" as const,
      durationValue: 10,
      seats: [YOU],
    };
    const single = (number: number) => ({
      hitTargetNumber: number,
      hitZoneKey: "SINGLE" as const,
      locationX: null,
      locationY: null,
    });
    const innings = [1, 2, 3, 4, 5, 6, 7, 8, 9, 1].flatMap((number) => [
      single(number),
      single(number),
      single(number),
    ]);
    const facts = factsAfter(baseballV2EngineFactory, config, innings);
    expect(summarizeProgress("BASEBALL_V2", config, facts)).toEqual({
      detail: "Game 2 · Inning 2 of 9",
      big: { value: "3", label: "RUNS" },
    });
  });
});

describe("summarizeProgress — BASEBALL_V1 1v1", () => {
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

  it("reads the second seat's own inning and runs after the first seat's visit", () => {
    const treble = {
      hitTargetNumber: 1,
      hitZoneKey: "TREBLE" as const,
      locationX: null,
      locationY: null,
    };
    const facts = factsAfter(baseballEngineFactory, config, [
      treble,
      treble,
      treble,
    ]);
    expect(summarizeProgress("BASEBALL_V1", config, facts)).toEqual({
      detail: "Inning 1 of 9",
      big: { value: "0", label: "RUNS" },
    });
  });
});

describe("summarizeProgress — BOBS27_V2", () => {
  it("summarises like V1 and shows a negative score", () => {
    const config = { ...bobs27Config, mode: "EASY" as const, startScore: -5 };
    expect(summarizeProgress("BOBS27_V2", config, EMPTY_FACTS)).toEqual({
      detail: "Double 1 of 21",
      big: { value: "-5", label: "POINTS" },
    });
  });
});

describe("summarizeProgress — BOBS27_V3", () => {
  it("summarises a timed run like an untimed one", () => {
    const config = {
      ...bobs27Config,
      mode: "EASY" as const,
      durationType: "MINUTES" as const,
      durationValue: 10,
    };
    expect(summarizeProgress("BOBS27_V3", config, EMPTY_FACTS)).toEqual({
      detail: "Double 1 of 21",
      big: { value: "27", label: "POINTS" },
    });
  });
});

describe("summarizeProgress — BULL_500_V1", () => {
  const config = {
    target: 500 as const,
    live_number: 20 as const,
    seats: [YOU],
  };
  const hit = (
    number: number | null,
    zone: "OUTER_SINGLE" | "OUTER_BULL" | "MISS",
  ) => ({
    hitTargetNumber: number,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });

  it("opens on zero toward 500", () => {
    expect(summarizeProgress("BULL_500_V1", config, EMPTY_FACTS)).toEqual({
      detail: "Solo · First to 500",
      big: { value: "0", label: "POINTS" },
    });
  });

  it("reads the running total after a scoring visit", () => {
    const facts = factsAfter(bull500EngineFactory, config, [
      hit(25, "OUTER_BULL"),
      hit(20, "OUTER_SINGLE"),
      hit(20, "OUTER_SINGLE"),
    ]);
    expect(summarizeProgress("BULL_500_V1", config, facts)?.big).toEqual({
      value: "40",
      label: "POINTS",
    });
  });
});

describe("summarizeProgress — BULL_500_V2", () => {
  const config = {
    target: 500 as const,
    liveNumber: 20 as const,
    durationType: "MINUTES" as const,
    durationValue: 10,
    seats: [YOU],
  };

  it("names the run on the board while timed", () => {
    expect(summarizeProgress("BULL_500_V2", config, EMPTY_FACTS)).toEqual({
      detail: "Solo · Run 1",
      big: { value: "0", label: "POINTS" },
    });
  });

  it("reads First to 500 untimed", () => {
    const untimed = { ...config, durationType: "UNTIMED", durationValue: null };
    expect(
      summarizeProgress("BULL_500_V2", untimed as never, EMPTY_FACTS)?.detail,
    ).toBe("Solo · First to 500");
  });
});

describe("summarizeProgress — SHOOT_OUT_V1", () => {
  const config = {
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const on = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("OUTER_SINGLE" as const),
    locationX: null,
    locationY: null,
  });

  it("opens with all twenty numbers open", () => {
    expect(summarizeProgress("SHOOT_OUT_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · 20 open",
      big: { value: "0", label: "POINTS" },
    });
  });

  it("counts closed numbers and reads the thrower's total", () => {
    const facts = factsAfter(shootOutEngineFactory, config, [
      on(20),
      on(19),
      on(null),
    ]);
    expect(summarizeProgress("SHOOT_OUT_V1", config, facts)?.detail).toBe(
      "2 players · 18 open",
    );
  });
});

describe("summarizeProgress — SCRAM_V1", () => {
  const config = {
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const on = (n: number | null) => ({
    hitTargetNumber: n,
    hitZoneKey: n === null ? ("MISS" as const) : ("OUTER_SINGLE" as const),
    locationX: null,
    locationY: null,
  });

  it("opens on phase 1 with all twenty-one targets open", () => {
    expect(summarizeProgress("SCRAM_V1", config, EMPTY_FACTS)).toEqual({
      detail: "Phase 1 of 2 · 21 open",
      big: { value: "0", label: "POINTS" },
    });
  });

  it("counts the Stopper's closes and reads the Scorer's total", () => {
    const facts = factsAfter(scramEngineFactory, config, [
      on(20),
      on(19),
      on(null),
      on(18),
      on(17),
      on(20),
    ]);
    expect(summarizeProgress("SCRAM_V1", config, facts)).toEqual({
      detail: "Phase 1 of 2 · 19 open",
      big: { value: "35", label: "POINTS" },
    });
  });
});

describe("summarizeProgress — STEEPLECHASE_V1", () => {
  const config = {
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const inner = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "INNER_SINGLE" as const,
    locationX: null,
    locationY: null,
  });

  it("opens on 20 with nothing cleared", () => {
    expect(summarizeProgress("STEEPLECHASE_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · On 20",
      big: { value: "0", label: "CLEARED" },
    });
  });

  it("reads the thrower's segment and segments cleared", () => {
    const facts = factsAfter(steeplechaseEngineFactory, config, [
      inner(20),
      inner(20),
      inner(1),
    ]);
    expect(summarizeProgress("STEEPLECHASE_V1", config, facts)).toEqual({
      detail: "2 players · On 1",
      big: { value: "1", label: "CLEARED" },
    });
  });
});

describe("summarizeProgress — MULLIGAN_V1", () => {
  const config = {
    numbers: [17, 14, 20, 9, 11, 3],
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const treble = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  });

  it("opens on the first number with nothing closed", () => {
    expect(summarizeProgress("MULLIGAN_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · On 17",
      big: { value: "0", label: "CLOSED" },
    });
  });

  it("reads the thrower's target and numbers closed", () => {
    const facts = factsAfter(mulliganEngineFactory, config, [
      treble(17),
      treble(17),
      treble(17),
      treble(20),
      treble(20),
      treble(20),
    ]);
    expect(summarizeProgress("MULLIGAN_V1", config, facts)).toEqual({
      detail: "2 players · On 14",
      big: { value: "1", label: "CLOSED" },
    });
  });
});

describe("summarizeProgress — BINGO_DARTS_V1", () => {
  const config = {
    cards: [
      [3, 9, 11, 14, 17],
      [1, 2, 4, 5, 6],
    ],
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const treble = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  });

  it("opens with the whole card to close", () => {
    expect(summarizeProgress("BINGO_DARTS_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · 5 to close",
      big: { value: "0", label: "CLOSED" },
    });
  });

  it("reads the thrower's numbers closed and what is left", () => {
    const facts = factsAfter(bingoDartsEngineFactory, config, [
      treble(17),
      treble(20),
      treble(20),
      treble(1),
      treble(2),
      treble(20),
    ]);
    expect(summarizeProgress("BINGO_DARTS_V1", config, facts)).toEqual({
      detail: "2 players · 4 to close",
      big: { value: "1", label: "CLOSED" },
    });
  });
});

describe("summarizeProgress — SHOVE_HAPENNY_V1", () => {
  const config = {
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const treble = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  });

  it("opens with all nine beds to close", () => {
    expect(summarizeProgress("SHOVE_HAPENNY_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · 9 beds to close",
      big: { value: "0", label: "CLOSED" },
    });
  });

  it("reads the next thrower's beds closed and what is left", () => {
    const facts = factsAfter(shoveHapennyEngineFactory, config, [
      treble(1),
      treble(20),
      treble(20),
      treble(1),
      treble(2),
      treble(20),
    ]);
    expect(summarizeProgress("SHOVE_HAPENNY_V1", config, facts)).toEqual({
      detail: "2 players · 8 beds to close",
      big: { value: "1", label: "CLOSED" },
    });
  });
});

describe("summarizeProgress — NOUGHTS_AND_CROSSES_V1", () => {
  const config = {
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const treble = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  });

  it("opens with all nine squares open", () => {
    expect(
      summarizeProgress("NOUGHTS_AND_CROSSES_V1", config, EMPTY_FACTS),
    ).toEqual({
      detail: "2 players · 9 open",
      big: { value: "0", label: "SQUARES" },
    });
  });

  it("reads the thrower's squares and the squares still open", () => {
    const facts = factsAfter(noughtsAndCrossesEngineFactory, config, [
      treble(9),
      treble(20),
      treble(20),
      treble(5),
      treble(20),
      treble(20),
    ]);
    expect(summarizeProgress("NOUGHTS_AND_CROSSES_V1", config, facts)).toEqual({
      detail: "2 players · 7 open",
      big: { value: "1", label: "SQUARES" },
    });
  });
});

describe("summarizeProgress — BOWLS_DARTS_V1", () => {
  const config = {
    target: 21,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const single = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "INNER_SINGLE" as const,
    locationX: null,
    locationY: null,
  });

  it("opens on the first end with the jack thrower's score", () => {
    expect(summarizeProgress("BOWLS_DARTS_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · End 1",
      big: { value: "0", label: "SCORE" },
    });
  });

  it("reads the end and the thrower's score", () => {
    const facts = factsAfter(
      bowlsDartsEngineFactory,
      config,
      [14, 11, 17, 20, 14, 15, 18, 5].map(single),
    );
    expect(summarizeProgress("BOWLS_DARTS_V1", config, facts)).toEqual({
      detail: "2 players · End 2",
      big: { value: "2", label: "SCORE" },
    });
  });
});

describe("summarizeProgress — LAWN_DARTS_V1", () => {
  const config = {
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const bull = (hitZoneKey: "INNER_BULL" | "OUTER_BULL") => ({
    hitTargetNumber: 25,
    hitZoneKey,
    locationX: null,
    locationY: null,
  });

  it("opens on round 1 with seat 1's score", () => {
    expect(summarizeProgress("LAWN_DARTS_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · Round 1",
      big: { value: "0", label: "SCORE" },
    });
  });

  it("reads the round and the thrower's total", () => {
    const facts = factsAfter(lawnDartsEngineFactory, config, [
      bull("INNER_BULL"),
      bull("INNER_BULL"),
      bull("OUTER_BULL"),
      bull("OUTER_BULL"),
    ]);
    expect(summarizeProgress("LAWN_DARTS_V1", config, facts)).toEqual({
      detail: "2 players · Round 2",
      big: { value: "6", label: "SCORE" },
    });
  });
});

describe("summarizeProgress — SNOOKER_DARTS_V1", () => {
  const config = {
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const single = (hitTargetNumber: number) => ({
    hitTargetNumber,
    hitZoneKey: "INNER_SINGLE" as const,
    locationX: null,
    locationY: null,
  });

  it("opens with 15 reds left and seat 1's score", () => {
    expect(summarizeProgress("SNOOKER_DARTS_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · 15 reds left",
      big: { value: "0", label: "SCORE" },
    });
  });

  it("reads the reds left and the thrower's total", () => {
    const facts = factsAfter(snookerDartsEngineFactory, config, [
      single(4),
      {
        ...single(20),
        intent: { intendedTargetNumber: 20, intendedZoneKey: null },
      },
    ]);
    expect(summarizeProgress("SNOOKER_DARTS_V1", config, facts)).toEqual({
      detail: "2 players · 14 reds left",
      big: { value: "7", label: "SCORE" },
    });
  });

  it("reads the last red in the singular", () => {
    const pink = {
      ...single(20),
      intent: { intendedTargetNumber: 20, intendedZoneKey: null },
    };
    const reds = Array.from({ length: 14 }, (_, i) => [single(i + 1), pink]);
    const facts = factsAfter(snookerDartsEngineFactory, config, reds.flat());
    expect(summarizeProgress("SNOOKER_DARTS_V1", config, facts)).toEqual({
      detail: "2 players · 1 red left",
      big: { value: "98", label: "SCORE" },
    });
  });
});

describe("summarizeProgress — BATTLESHIP_DARTS_V1", () => {
  const config = {
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };

  it("reads the race to eight and the thrower's ships sunk", () => {
    expect(
      summarizeProgress("BATTLESHIP_DARTS_V1", config, EMPTY_FACTS),
    ).toEqual({
      detail: "2 players · First to sink 8",
      big: { value: "0", label: "SUNK" },
    });
    const facts = factsAfter(battleshipDartsEngineFactory, config, [
      {
        hitTargetNumber: 20,
        hitZoneKey: "TREBLE",
        locationX: null,
        locationY: null,
        declaredResultKey: "SUNK_SUBMARINE",
      },
    ]);
    expect(summarizeProgress("BATTLESHIP_DARTS_V1", config, facts)).toEqual({
      detail: "2 players · First to sink 8",
      big: { value: "1", label: "SUNK" },
    });
  });
});

describe("summarizeProgress — NEIGHBOURS_V1", () => {
  const config = {
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };

  it("reads the card size and the thrower's targets marked", () => {
    expect(summarizeProgress("NEIGHBOURS_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · 23 targets",
      big: { value: "0", label: "MARKED" },
    });
    const facts = factsAfter(neighboursEngineFactory, config, [
      {
        hitTargetNumber: 6,
        hitZoneKey: "TREBLE",
        locationX: null,
        locationY: null,
      },
    ]);
    expect(summarizeProgress("NEIGHBOURS_V1", config, facts)).toEqual({
      detail: "2 players · 23 targets",
      big: { value: "3", label: "MARKED" },
    });
  });

  it("names a one-seat game solo", () => {
    expect(
      summarizeProgress("NEIGHBOURS_V1", { seats: [YOU] }, EMPTY_FACTS)?.detail,
    ).toBe("Solo · 23 targets");
  });
});

describe("summarizeProgress — TENNIS_DARTS_V1", () => {
  const config = {
    sets: 1 as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const ace = {
    hitTargetNumber: 20,
    hitZoneKey: "DOUBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("opens on set 1 with no games", () => {
    expect(summarizeProgress("TENNIS_DARTS_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · Set 1",
      big: { value: "0", label: "GAMES" },
    });
  });

  it("reads the thrower's games in the set", () => {
    const facts = factsAfter(
      tennisDartsEngineFactory,
      config,
      Array.from({ length: 8 }, () => ace),
    );
    expect(summarizeProgress("TENNIS_DARTS_V1", config, facts)).toEqual({
      detail: "2 players · Set 1",
      big: { value: "1", label: "GAMES" },
    });
  });
});

describe("summarizeProgress — ACES_V1", () => {
  const config = {
    sets: 1 as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const ace = {
    hitTargetNumber: 20,
    hitZoneKey: "DOUBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("opens on set 1 with no games", () => {
    expect(summarizeProgress("ACES_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · Set 1",
      big: { value: "0", label: "GAMES" },
    });
  });

  it("reads the thrower's games in the set", () => {
    const facts = factsAfter(
      acesEngineFactory,
      config,
      Array.from({ length: 8 }, () => ace),
    );
    expect(summarizeProgress("ACES_V1", config, facts)).toEqual({
      detail: "2 players · Set 1",
      big: { value: "1", label: "GAMES" },
    });
  });
});

describe("summarizeProgress — BLACKJACK_DARTS_V1", () => {
  const config = {
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const single = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "OUTER_SINGLE" as const,
    locationX: null,
    locationY: null,
  });

  it("opens with every seat to throw", () => {
    expect(
      summarizeProgress("BLACKJACK_DARTS_V1", config, EMPTY_FACTS),
    ).toEqual({
      detail: "2 players · 2 to throw",
      big: { value: "0", label: "TOTAL" },
    });
  });

  it("reads the thrower's running total and the seats still to throw", () => {
    const facts = factsAfter(blackjackDartsEngineFactory, config, [
      single(20),
      single(5),
      single(8),
    ]);
    expect(summarizeProgress("BLACKJACK_DARTS_V1", config, facts)).toEqual({
      detail: "2 players · 1 to throw",
      big: { value: "8", label: "TOTAL" },
    });
  });
});

describe("summarizeProgress — POKER_DARTS_V1", () => {
  const config = {
    rounds: 3,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const single = (n: number) => ({
    hitTargetNumber: n,
    hitZoneKey: "OUTER_SINGLE" as const,
    locationX: null,
    locationY: null,
  });

  it("opens on round one at zero points", () => {
    expect(summarizeProgress("POKER_DARTS_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · Round 1 of 3",
      big: { value: "0", label: "POINTS" },
    });
  });

  it("reads the round and the thrower's points after a won round", () => {
    const facts = factsAfter(pokerDartsEngineFactory, config, [
      single(20),
      single(20),
      single(8),
      single(5),
      single(9),
      single(1),
    ]);
    expect(summarizeProgress("POKER_DARTS_V1", config, facts)).toEqual({
      detail: "2 players · Round 2 of 3",
      big: { value: "1", label: "POINTS" },
    });
  });
});

describe("summarizeProgress — FIVES_V1", () => {
  const config = {
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const hit = (number: number, zone: "OUTER_SINGLE" | "TREBLE") => ({
    hitTargetNumber: number,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });

  it("opens on the first seat at zero toward 51", () => {
    expect(summarizeProgress("FIVES_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · First to 51",
      big: { value: "0", label: "POINTS" },
    });
  });

  it("reads the active seat's total after a scoring visit", () => {
    const facts = factsAfter(fivesEngineFactory, config, [
      hit(20, "OUTER_SINGLE"),
      hit(20, "OUTER_SINGLE"),
      hit(5, "OUTER_SINGLE"),
      hit(20, "OUTER_SINGLE"),
    ]);
    expect(summarizeProgress("FIVES_V1", config, facts)).toEqual({
      detail: "2 players · First to 51",
      big: { value: "0", label: "POINTS" },
    });
    const afterBoth = factsAfter(fivesEngineFactory, config, [
      hit(20, "OUTER_SINGLE"),
      hit(20, "OUTER_SINGLE"),
      hit(5, "OUTER_SINGLE"),
      hit(1, "OUTER_SINGLE"),
      hit(1, "OUTER_SINGLE"),
      hit(1, "OUTER_SINGLE"),
    ]);
    expect(summarizeProgress("FIVES_V1", config, afterBoth)?.big).toEqual({
      value: "9",
      label: "POINTS",
    });
  });
});

describe("summarizeProgress — ACE_V1", () => {
  const config = {
    rounds: 8,
    drawSeed: 7,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const target = aceTargetFor(config.drawSeed, 0);
  const onTarget =
    target === 25
      ? { hitTargetNumber: 25, hitZoneKey: "INNER_BULL" as const }
      : { hitTargetNumber: target, hitZoneKey: "TREBLE" as const };
  const miss = { hitTargetNumber: null, hitZoneKey: "MISS" as const };
  const dart = (shot: typeof miss | typeof onTarget) => ({
    ...shot,
    locationX: null,
    locationY: null,
  });

  it("opens on round 1 of the configured rounds at zero", () => {
    expect(summarizeProgress("ACE_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · Round 1 of 8",
      big: { value: "0", label: "POINTS" },
    });
  });

  it("follows the active seat's total and round", () => {
    const facts = factsAfter(aceEngineFactory, config, [
      dart(onTarget),
      dart(miss),
      dart(miss),
      dart(miss),
      dart(miss),
      dart(miss),
    ]);
    expect(summarizeProgress("ACE_V1", config, facts)).toEqual({
      detail: "2 players · Round 2 of 8",
      big: { value: String(target === 25 ? 6 : 3), label: "POINTS" },
    });
  });
});

describe("summarizeProgress — KILLER_V1", () => {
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
    lives: 3 as const,
    seatNumbers: [20, 19],
  };
  const dart = (number: number, zone: "DOUBLE" | "OUTER_SINGLE") => ({
    hitTargetNumber: number,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });

  it("opens on the first seat's lives and Not Killer", () => {
    expect(summarizeProgress("KILLER_V1", config, EMPTY_FACTS)).toEqual({
      detail: "1v1 · Not Killer",
      big: { value: "3", label: "LIVES" },
    });
  });

  it("reads the active seat's Killer status across visits", () => {
    const afterP1 = factsAfter(killerEngineFactory, config, [
      dart(20, "DOUBLE"),
      dart(1, "OUTER_SINGLE"),
      dart(1, "OUTER_SINGLE"),
    ]);
    expect(summarizeProgress("KILLER_V1", config, afterP1)).toEqual({
      detail: "1v1 · Not Killer",
      big: { value: "3", label: "LIVES" },
    });
    const afterP2 = factsAfter(killerEngineFactory, config, [
      dart(20, "DOUBLE"),
      dart(1, "OUTER_SINGLE"),
      dart(1, "OUTER_SINGLE"),
      dart(19, "DOUBLE"),
      dart(1, "OUTER_SINGLE"),
      dart(1, "OUTER_SINGLE"),
    ]);
    expect(summarizeProgress("KILLER_V1", config, afterP2)).toEqual({
      detail: "1v1 · Killer",
      big: { value: "3", label: "LIVES" },
    });
  });

  it("shows the active seat's reduced lives", () => {
    const afterHit = factsAfter(killerEngineFactory, config, [
      dart(20, "DOUBLE"),
      dart(19, "DOUBLE"),
      dart(1, "OUTER_SINGLE"),
    ]);
    expect(summarizeProgress("KILLER_V1", config, afterHit)).toEqual({
      detail: "1v1 · Not Killer",
      big: { value: "2", label: "LIVES" },
    });
  });
});

describe("summarizeProgress — FOLLOW_THE_LEADER_V1", () => {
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
    lives: 3 as const,
  };

  it("opens on the first seat's lives", () => {
    expect(
      summarizeProgress("FOLLOW_THE_LEADER_V1", config, EMPTY_FACTS),
    ).toEqual({
      detail: "1v1 · Follow the Leader",
      big: { value: "3", label: "LIVES" },
    });
  });

  const sd = (number: number) => ({
    hitTargetNumber: number,
    hitZoneKey: "OUTER_SINGLE" as const,
    locationX: null,
    locationY: null,
  });
  const opened = {
    hitTargetNumber: 18,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("a failed matcher visit costs a life; the leader's lives still show", () => {
    const facts = factsAfter(followTheLeaderEngineFactory, config, [
      opened,
      sd(18),
      sd(18),
      sd(18),
    ]);
    expect(summarizeProgress("FOLLOW_THE_LEADER_V1", config, facts)).toEqual({
      detail: "1v1 · Follow the Leader",
      big: { value: "3", label: "LIVES" },
    });
  });

  it("a kept target hands the visit back to the matcher at their reduced lives", () => {
    const facts = factsAfter(followTheLeaderEngineFactory, config, [
      opened,
      sd(18),
      sd(18),
      sd(18),
      { kind: "KEEP" as const },
    ]);
    expect(summarizeProgress("FOLLOW_THE_LEADER_V1", config, facts)).toEqual({
      detail: "1v1 · Follow the Leader",
      big: { value: "2", label: "LIVES" },
    });
  });
});

describe("summarizeProgress — PRISONER_V1", () => {
  const config: Seated<PrisonerSnapshot> = {
    darts: 3,
    seats: [
      {
        participantRef: "p1",
        displayName: "L",
        sideKey: "A",
        participantTypeKey: "PLAYER",
      },
      {
        participantRef: "p2",
        displayName: "G",
        sideKey: "B",
        participantTypeKey: "GUEST",
      },
    ],
  };

  it("opens on the first seat's three held darts", () => {
    expect(summarizeProgress("PRISONER_V1", config, EMPTY_FACTS)).toEqual({
      detail: "1v1 · Prisoner",
      big: { value: "3", label: "DARTS" },
    });
  });

  it("shows the thrower's darts held mid-visit after a dart is prisoned", () => {
    const point = zoneCentroid(1, "INNER_SINGLE");
    if (!point) throw new Error("no centroid");
    const facts = factsAfter(prisonerEngineFactory, config, [
      {
        hitTargetNumber: 1,
        hitZoneKey: "INNER_SINGLE" as const,
        locationX: point.x,
        locationY: point.y,
      },
    ]);
    expect(summarizeProgress("PRISONER_V1", config, facts)).toEqual({
      detail: "1v1 · Prisoner",
      big: { value: "2", label: "DARTS" },
    });
  });
});

describe("summarizeProgress — GOTCHA_V1", () => {
  const config = {
    target: 301 as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };

  it("opens on the first seat at zero toward exactly 301", () => {
    expect(summarizeProgress("GOTCHA_V1", config, EMPTY_FACTS)).toEqual({
      detail: "1v1 · First to exactly 301",
      big: { value: "0", label: "POINTS" },
    });
  });

  it("reads the active seat's total", () => {
    const facts = factsAfter(gotchaEngineFactory, config, [100, 60, 40]);
    expect(summarizeProgress("GOTCHA_V1", config, facts)?.big).toEqual({
      value: "60",
      label: "POINTS",
    });
  });
});

describe("summarizeProgress — OVERS_V1", () => {
  const config = {
    lives: 3 as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };

  it("reads the round and the active seat's target, none before its opening visit", () => {
    expect(summarizeProgress("OVERS_V1", config, EMPTY_FACTS)).toEqual({
      detail: "1v1 · Round 1",
      big: null,
    });
    const facts = factsAfter(oversEngineFactory, config, [100, 60]);
    expect(summarizeProgress("OVERS_V1", config, facts)).toEqual({
      detail: "1v1 · Round 2",
      big: { value: "100", label: "TARGET" },
    });
  });
});

describe("summarizeProgress — KNOCKOUT_V1", () => {
  const config = {
    strikes: 3 as const,
    seats: [
      YOU,
      { ...YOU, participantRef: "p2", sideKey: "B" },
      { ...YOU, participantRef: "p3", sideKey: "C" },
    ],
  };

  it("reads the round, the seats still in and the shared target, none before the opening visit", () => {
    expect(summarizeProgress("KNOCKOUT_V1", config, EMPTY_FACTS)).toEqual({
      detail: "Round 1 · 3 left",
      big: null,
    });
    const facts = factsAfter(knockoutEngineFactory, config, [100, 60, 100]);
    expect(summarizeProgress("KNOCKOUT_V1", config, facts)).toEqual({
      detail: "Round 2 · 3 left",
      big: { value: "100", label: "TARGET" },
    });
  });
});

describe("summarizeProgress — HIGH_AND_LOW_V1", () => {
  const config = {
    lives: 3 as const,
    seats: [
      YOU,
      { ...YOU, participantRef: "p2", sideKey: "B" },
      { ...YOU, participantRef: "p3", sideKey: "C" },
    ],
  };

  it("reads the round, the seats still in and the shared target a re-throw set", () => {
    expect(summarizeProgress("HIGH_AND_LOW_V1", config, EMPTY_FACTS)).toEqual({
      detail: "Round 1 · 3 left",
      big: null,
    });
    const facts = factsAfter(
      highAndLowEngineFactory,
      config,
      [100, 120, 90, 50],
    );
    expect(summarizeProgress("HIGH_AND_LOW_V1", config, facts)).toEqual({
      detail: "Round 2 · 3 left",
      big: { value: "50", label: "TARGET" },
    });
  });
});

describe("summarizeProgress — INDY_500_V1", () => {
  const config = {
    target: 500 as const,
    pitInterval: 100 as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const t20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("opens on the first seat at zero toward exactly 500", () => {
    expect(summarizeProgress("INDY_500_V1", config, EMPTY_FACTS)).toEqual({
      detail: "2 players · Exactly 500, pit stop every 100",
      big: { value: "0", label: "POINTS" },
    });
  });

  it("reads the active seat's total", () => {
    const facts = factsAfter(indy500EngineFactory, config, [t20, t20, t20]);
    expect(summarizeProgress("INDY_500_V1", config, facts)?.big).toEqual({
      value: "0",
      label: "POINTS",
    });
  });
});

describe("summarizeProgress — CASTLE_V1", () => {
  const config = {
    bricks: 15 as const,
    seatNumbers: [20, 19],
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const t20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("opens on the first seat with no bricks", () => {
    expect(summarizeProgress("CASTLE_V1", config, EMPTY_FACTS)).toEqual({
      detail: "1v1 · First to 15 bricks",
      big: { value: "0", label: "BRICKS" },
    });
  });

  it("reads the active seat's bricks", () => {
    const facts = factsAfter(castleEngineFactory, config, [t20, t20]);
    expect(summarizeProgress("CASTLE_V1", config, facts)?.big).toEqual({
      value: "6",
      label: "BRICKS",
    });
  });
});

describe("summarizeProgress — ENGLISH_CRICKET_V1", () => {
  const config = {
    wickets: 10 as const,
    runThreshold: 40 as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const t20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("reads the innings and the batter's runs", () => {
    expect(
      summarizeProgress("ENGLISH_CRICKET_V1", config, EMPTY_FACTS),
    ).toEqual({
      detail: "1v1 · Innings 1",
      big: { value: "0", label: "RUNS" },
    });
    const facts = factsAfter(englishCricketEngineFactory, config, [
      t20,
      t20,
      t20,
    ]);
    expect(summarizeProgress("ENGLISH_CRICKET_V1", config, facts)?.big).toEqual(
      {
        value: "140",
        label: "RUNS",
      },
    );
  });
});

describe("summarizeProgress — HARE_AND_HOUNDS_V1", () => {
  const config = {
    hareStart: 20 as const,
    houndStart: 5 as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const t20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("reads the thrower's role and the number it stands on", () => {
    expect(
      summarizeProgress("HARE_AND_HOUNDS_V1", config, EMPTY_FACTS),
    ).toEqual({
      detail: "1v1 · Hare",
      big: { value: "20", label: "ON" },
    });
    const facts = factsAfter(hareAndHoundsEngineFactory, config, [
      t20,
      t20,
      t20,
    ]);
    expect(summarizeProgress("HARE_AND_HOUNDS_V1", config, facts)).toEqual({
      detail: "1v1 · Hound",
      big: { value: "5", label: "ON" },
    });
  });
});

describe("summarizeProgress — FOOTBALL_DARTS_V1", () => {
  const config = {
    goalsToWin: 10 as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const t20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("reads the goal target and the thrower's goals", () => {
    expect(summarizeProgress("FOOTBALL_DARTS_V1", config, EMPTY_FACTS)).toEqual(
      {
        detail: "1v1 · First to 10",
        big: { value: "0", label: "GOALS" },
      },
    );
    const facts = factsAfter(footballDartsEngineFactory, config, [
      t20,
      t20,
      t20,
    ]);
    expect(summarizeProgress("FOOTBALL_DARTS_V1", config, facts)?.big).toEqual({
      value: "0",
      label: "GOALS",
    });
  });
});

describe("summarizeProgress — WARFARE_V1", () => {
  const config = {
    soldiers: 10 as const,
    playerArmy: "BOTTOM" as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const t20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("reads the thrower's army and its soldiers left", () => {
    expect(summarizeProgress("WARFARE_V1", config, EMPTY_FACTS)).toEqual({
      detail: "1v1 · Bottom",
      big: { value: "10", label: "SOLDIERS" },
    });
    const facts = factsAfter(warfareEngineFactory, config, [t20, t20, t20]);
    expect(summarizeProgress("WARFARE_V1", config, facts)).toEqual({
      detail: "1v1 · Top",
      big: { value: "9", label: "SOLDIERS" },
    });
  });
});

describe("summarizeProgress — GOLD_HUNT_V1", () => {
  const config = {
    rounds: 10,
    target: 181 as const,
    goldPerHit: 3 as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const t20 = {
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("reads the thrower's round and gold", () => {
    expect(summarizeProgress("GOLD_HUNT_V1", config, EMPTY_FACTS)).toEqual({
      detail: "1v1 · Round 1 of 10",
      big: { value: "0", label: "GOLD" },
    });
    const facts = factsAfter(goldHuntEngineFactory, config, [
      t20,
      t20,
      t20,
      t20,
      t20,
      t20,
    ]);
    expect(summarizeProgress("GOLD_HUNT_V1", config, facts)).toEqual({
      detail: "1v1 · Round 2 of 10",
      big: { value: "0", label: "GOLD" },
    });
  });
});

describe("summarizeProgress — GOLF_DARTS_V1", () => {
  const config = {
    holes: 9 as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const d1 = {
    hitTargetNumber: 1,
    hitZoneKey: "DOUBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("reads the thrower's hole and nine-hole strokes", () => {
    expect(summarizeProgress("GOLF_DARTS_V1", config, EMPTY_FACTS)).toEqual({
      detail: "1v1 · Hole 1 of 9",
      big: { value: "0", label: "STROKES" },
    });
    const facts = factsAfter(golfDartsEngineFactory, config, Array(6).fill(d1));
    expect(summarizeProgress("GOLF_DARTS_V1", config, facts)).toEqual({
      detail: "1v1 · Hole 2 of 9",
      big: { value: "1", label: "STROKES" },
    });
  });
});

describe("summarizeProgress — BOWLING_DARTS_V1", () => {
  const config = {
    alleyNumber: 17,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const point = zoneCentroid(17, "TREBLE")!;
  const strike = {
    hitTargetNumber: 17,
    hitZoneKey: "TREBLE" as const,
    locationX: point.x,
    locationY: point.y,
  };

  it("reads the thrower's frame and running total", () => {
    expect(summarizeProgress("BOWLING_DARTS_V1", config, EMPTY_FACTS)).toEqual({
      detail: "1v1 · Frame 1 of 10",
      big: { value: "0", label: "TOTAL" },
    });
    const facts = factsAfter(bowlingDartsEngineFactory, config, [
      strike,
      strike,
      strike,
    ]);
    expect(summarizeProgress("BOWLING_DARTS_V1", config, facts)).toEqual({
      detail: "1v1 · Frame 2 of 10",
      big: { value: "10", label: "TOTAL" },
    });
  });
});

describe("summarizeProgress — DOLF_V1", () => {
  const config = {
    holes: 20 as const,
    seats: [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }],
  };
  const eagle = {
    hitTargetNumber: 1,
    hitZoneKey: "TREBLE" as const,
    locationX: null,
    locationY: null,
  };

  it("reads the thrower's hole and total", () => {
    expect(summarizeProgress("DOLF_V1", config, EMPTY_FACTS)).toEqual({
      detail: "1v1 · Hole 1 of 20",
      big: { value: "0", label: "TOTAL" },
    });
    const par = { ...eagle, hitZoneKey: "OUTER_SINGLE" as const };
    const facts = factsAfter(dolfEngineFactory, config, [
      eagle,
      eagle,
      eagle,
      par,
      par,
      par,
    ]);
    expect(summarizeProgress("DOLF_V1", config, facts)).toEqual({
      detail: "1v1 · Hole 2 of 20",
      big: { value: "-6", label: "TOTAL" },
    });
  });
});

describe("summarizeProgress — DOUBLES_TRAINING_V3", () => {
  it("summarises a timed session like V1", () => {
    const config = {
      ...doublesConfig,
      durationType: "MINUTES" as const,
      durationValue: 10,
    };
    expect(
      summarizeProgress("DOUBLES_TRAINING_V3", config, EMPTY_FACTS),
    ).toEqual({
      detail: "High → Low",
      big: { value: "D20", label: "TARGET" },
    });
  });
});

describe("summarizeProgress — DOUBLES_TRAINING_V2", () => {
  it("summarises like V1", () => {
    const config = { ...doublesConfig, mode: "CHALLENGE" as const };
    expect(
      summarizeProgress("DOUBLES_TRAINING_V2", config, EMPTY_FACTS),
    ).toEqual({
      detail: "High → Low",
      big: { value: "D20", label: "TARGET" },
    });
  });
});

describe("summarizeProgress — the settings versions of the score races", () => {
  const seats = [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }];
  const miss = {
    hitTargetNumber: null,
    hitZoneKey: "MISS" as const,
    locationX: null,
    locationY: null,
  };

  it("names an extra round once the regular rounds end level", () => {
    const ace = {
      rounds: 3,
      drawSeed: 7,
      equalTotals: "EXTRA_ROUND" as const,
      seats,
    };
    const aceFacts = factsAfter(aceEngineFactory, ace, Array(18).fill(miss));
    expect(summarizeProgress("ACE_V2", ace, aceFacts)?.detail).toBe(
      "2 players · Extra round",
    );
    const gold = {
      rounds: 5,
      target: 181 as const,
      goldPerHit: 3 as const,
      equalGold: "EXTRA_ROUND" as const,
      seats,
    };
    const goldFacts = factsAfter(
      goldHuntEngineFactory,
      gold,
      Array(30).fill(miss),
    );
    expect(summarizeProgress("GOLD_HUNT_V2", gold, goldFacts)?.detail).toBe(
      "1v1 · Extra round",
    );
  });

  it("reads the chosen rounds and targets", () => {
    expect(
      summarizeProgress("BLACKJACK_DARTS_V2", { rounds: 3, seats }, EMPTY_FACTS)
        ?.detail,
    ).toContain("Round 1 of 3");
    expect(
      summarizeProgress(
        "NEIGHBOURS_V2",
        { bulls: "PICKS_ONLY", seats },
        EMPTY_FACTS,
      )?.detail,
    ).toBe("2 players · 23 targets");
    expect(
      summarizeProgress(
        "GOTCHA_V2",
        { target: 501, finish: "ANY", kill: "RESET", seats },
        EMPTY_FACTS,
      )?.detail,
    ).toContain("501");
    expect(
      summarizeProgress(
        "FIVES_V2",
        { target: 101, finish: "EXACT", offBoard: "VOID", seats },
        EMPTY_FACTS,
      )?.detail,
    ).toContain("101");
    expect(
      summarizeProgress(
        "INDY_500_V2",
        { target: 250, pitInterval: 50, pitStop: 20, seats },
        EMPTY_FACTS,
      )?.detail,
    ).toContain("250");
  });
});

describe("summarizeProgress — the settings versions of the last-standing games", () => {
  const seats = [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }];
  const settings = {
    OVERS_V2: { lives: 5, direction: "UNDER" },
    KNOCKOUT_V2: {
      strikes: 5,
      equalScore: "STRIKE",
      targetFrom: "LAST_VISIT",
    },
    HIGH_AND_LOW_V2: { lives: 7, equalScore: "BEATS" },
    FOLLOW_THE_LEADER_V2: {
      lives: 5,
      match: "ANY_RING",
      offHand: "EVERY_TARGET",
    },
    STEEPLECHASE_V2: {
      fences: 7,
      clearWith: "ANY_SINGLE",
      visitsPerNumber: 4,
      finish: "EITHER_BULL",
    },
  } as const;

  it.each(Object.entries(settings))("summarises %s like V1", (key, config) => {
    const later = summarizeProgress(key, { ...config, seats }, EMPTY_FACTS);
    const first = summarizeProgress(
      key.replace("_V2", "_V1"),
      { lives: 3, strikes: 3, seats },
      EMPTY_FACTS,
    );
    expect(later?.detail).toBe(first?.detail);
  });

  it("shows the chosen lives", () => {
    const config = { ...settings.FOLLOW_THE_LEADER_V2, seats };
    expect(
      summarizeProgress("FOLLOW_THE_LEADER_V2", config, EMPTY_FACTS)?.big
        ?.value,
    ).toBe("5");
  });
});

describe("summarizeProgress — the settings versions of the claim-the-board games", () => {
  const seats = [YOU, { ...YOU, participantRef: "p2", sideKey: "B" }];
  const numbers = [20, 19, 18, 17, 16, 15];

  it.each([
    ["SHOOT_OUT_V2", { bull: true }, "21 open"],
    [
      "CASTLE_V2",
      { bricks: 10, finishOnBull: true, seatNumbers: [20, 5] },
      "First to 10 bricks",
    ],
    [
      "BINGO_DARTS_V2",
      {
        cards: [
          [1, 2, 3, 4, 5, 6, 7],
          [8, 9, 10, 11, 12, 13, 14],
        ],
        order: "ANY",
      },
      "7 to close",
    ],
    ["SHOVE_HAPENNY_V2", { beds: 15, surplus: "LOST" }, "15 beds to close"],
    [
      "MULLIGAN_V2",
      { numbers, marksWith: "TREBLE", marksToClose: 3, order: "ANY" },
      "On any open number",
    ],
    [
      "MULLIGAN_V2",
      { numbers, marksWith: "TREBLE", marksToClose: 3, order: "LISTED" },
      "On 20",
    ],
    ["BATTLESHIP_DARTS_V2", { fleet: "SMALL" }, "First to sink 6"],
    ["GOLF_DARTS_V2", { holes: 18, innerSingle: 3 }, "Hole 1 of 18"],
    ["DOLF_V2", { holes: "BACK_NINE", bullBonus: true }, "Hole 11 of 19"],
    [
      "SCRAM_V2",
      { targets: "HIGH", marksToClose: 3, closingOrder: "IN_ORDER" },
      "7 open",
    ],
  ])("%s reads its own settings: %o", (key, config, text) => {
    expect(
      summarizeProgress(key, { ...config, seats }, EMPTY_FACTS)?.detail,
    ).toContain(text);
  });

  it.each([
    ["NOUGHTS_AND_CROSSES_V2", { grid: "DOUBLES" }, {}],
    [
      "WARFARE_V2",
      { lives: 3, hits: "DOUBLE_TREBLE", playerArmy: "TOP" },
      { playerArmy: "TOP" },
    ],
    ["PRISONER_V2", { darts: 3, advanceWith: "DOUBLE" }, { darts: 3 }],
  ])("%s summarises its start like V1", (key, config, first) => {
    expect(
      summarizeProgress(key, { ...config, seats }, EMPTY_FACTS)?.detail,
    ).toBe(
      summarizeProgress(
        key.replace("_V2", "_V1"),
        { ...first, seats },
        EMPTY_FACTS,
      )?.detail,
    );
  });
});

describe("summarizeProgress — headline of a seat that has not thrown", () => {
  const seats = [
    { participantRef: "p1", sideKey: "A", participantTypeKey: "PLAYER" },
    { participantRef: "p2", sideKey: "B", participantTypeKey: "GUEST" },
  ];

  it("is a zero, not an absent value", () => {
    expect(
      summarizeProgress(
        "FOOTBALL_DARTS_V1",
        { goalsToWin: 10, seats },
        EMPTY_FACTS,
      ),
    ).toEqual({
      detail: "1v1 · First to 10",
      big: { value: "0", label: "GOALS" },
    });
  });
});
