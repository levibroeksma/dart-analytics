import {
  bull500RulesOf,
  foldBull500State,
} from "@modules/game/bull-500.engine.module";
import {
  castleRulesOf,
  foldCastleState,
} from "@modules/game/castle.engine.module";
import {
  fivesRulesOf,
  foldFivesState,
} from "@modules/game/fives.engine.module";
import {
  foldGotchaState,
  gotchaRulesOf,
} from "@modules/game/gotcha.engine.module";
import {
  foldIndy500State,
  indy500RulesOf,
} from "@modules/game/indy-500.engine.module";
import { playersLabel, seatProgress } from "./progress-kit";

const fives = seatProgress({
  fold: foldFivesState,
  value: "total",
  label: "POINTS",
  detail: ({ config }) => [
    playersLabel(config),
    `First to ${fivesRulesOf(config).target}`,
  ],
});

const bull500 = seatProgress({
  fold: foldBull500State,
  value: "total",
  label: "POINTS",
  detail: ({ seat, config }) => [
    "Solo",
    seat?.timed
      ? `Run ${seat.timed.run}`
      : `First to ${bull500RulesOf(config).target}`,
  ],
});

const gotcha = seatProgress({
  fold: foldGotchaState,
  value: "total",
  label: "POINTS",
  detail: ({ config }) => [
    "1v1",
    `First to exactly ${gotchaRulesOf(config).target}`,
  ],
});

const indy500 = seatProgress({
  fold: foldIndy500State,
  value: "total",
  label: "POINTS",
  detail: ({ config }) => {
    const { target, pitInterval } = indy500RulesOf(config);
    return [
      playersLabel(config),
      `Exactly ${target}, pit stop every ${pitInterval}`,
    ];
  },
});

const castle = seatProgress({
  fold: foldCastleState,
  value: "bricks",
  label: "BRICKS",
  detail: ({ config }) => [
    "1v1",
    `First to ${castleRulesOf(config).bricks} bricks`,
  ],
});

/** Session summaries of the races to a total, by ruleset version. */
export const raceProgress = {
  FIVES_V1: fives,
  FIVES_V2: fives,
  BULL_500_V1: bull500,
  BULL_500_V2: bull500,
  BULL_500_V3: bull500,
  GOTCHA_V1: gotcha,
  GOTCHA_V2: gotcha,
  INDY_500_V1: indy500,
  INDY_500_V2: indy500,
  CASTLE_V1: castle,
  CASTLE_V2: castle,
};
