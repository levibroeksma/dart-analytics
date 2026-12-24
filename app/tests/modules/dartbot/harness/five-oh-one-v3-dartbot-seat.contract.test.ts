import { describe, expect, it } from "vitest";
import { fiveOhOneV3EngineFactory } from "@modules/game/five-oh-one.engine.module";
import { botDartObservationAt, x01BotIntent } from "@lib/game/play-bot-seat";
import type { DartbotSeat } from "@lib/types";
import type { X01InRule, X01OutRule } from "@modules/types";

const MAX_DARTS = 300;
const BOT_REF = "bot-1";

const bot = {
  participantRef: BOT_REF,
  displayName: "DartBot",
  sideKey: "A",
  participantTypeKey: "DARTBOT" as const,
  dartbot: { level: 8, seed: 424242, levelSource: "MANUAL" as const },
} as unknown as DartbotSeat;

const IN_RULES: X01InRule[] = ["STRAIGHT_IN", "DOUBLE_IN", "MASTER_IN"];
const OUT_RULES: X01OutRule[] = ["DOUBLE_OUT", "MASTER_OUT", "STRAIGHT_OUT"];
const PAIRS = IN_RULES.flatMap((inRule) =>
  OUT_RULES.map((outRule) => ({ inRule, outRule })),
);

describe("DartBot-driven 501 under every in and out rule", () => {
  it.each(PAIRS)("finishes a leg under $inRule / $outRule", (rules) => {
    const engine = fiveOhOneV3EngineFactory.create({
      startingScore: 501,
      legs: { mode: "FIRST_TO", count: 1 },
      sets: null,
      winByTwo: null,
      checkIn: rules.inRule,
      checkOut: rules.outRule,
      maxVisitScore: 180,
      maxDartsPerTurn: 3,
      durationType: "MATCH",
      durationValue: null,
      seats: [bot],
    });
    let darts = 0;
    while (engine.state().status === "IN_PROGRESS" && darts < MAX_DARTS) {
      const seat = engine.state().seats[0]!;
      const intent = x01BotIntent(
        seat.remainingScore,
        bot,
        rules,
        seat.isClosed === true,
      );
      engine.record(botDartObservationAt(bot, darts, intent));
      darts += 1;
    }
    expect(engine.state().status).toBe("WON");
  });
});
