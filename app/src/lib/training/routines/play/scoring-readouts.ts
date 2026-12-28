import { boardTargetLabel } from "@modules/game/board-progression.module";
import { HALVE_IT_PATH } from "@modules/training/exercises/halve-it.engine.module";
import { JDC_CHALLENGE_TARGETS } from "@modules/training/exercises/jdc-challenge.engine.module";
import { wholePercentageDisplay } from "@lib/game/play-visit-stats";
import {
  countReadouts,
  pathChipReadouts,
  rateReadouts,
  stateReadouts,
} from "./readouts";

/** Chips per page for JDC Challenge: three keep each of its parts on pages of its own. */
const JDC_CHIPS = 3;

const BULL_TIER_LABELS = {
  BULLSEYE: "Bullseye",
  OUTER_BULL: "Outer bull",
  MISS: "Miss",
};

/** Panel readouts of the exercises that score a target, a visit or the bull. */
export const scoringReadouts = {
  ...countReadouts("scoreThresholdEngine", {
    scoreThresholdBeats: "beats",
    scoreThresholdVisits: "visits",
    scoreThresholdVisitTotal: "currentVisitTotal",
  }),
  ...stateReadouts("scoreThresholdEngine", null as number | null, {
    scoreThresholdLastVisitTotal: (state) => state.lastVisitTotal,
  }),
  ...rateReadouts("scoreThresholdEngine", {
    scoreThresholdBeatRate: ["beats", "visits"],
  }),

  ...countReadouts("hitCountEngine", {
    hitCountHits: "hits",
    hitCountDartsLeft: "dartsLeftOnTarget",
    hitCountPasses: "passes",
  }),
  ...stateReadouts("hitCountEngine", "", {
    hitCountTargetLabel: (state) => boardTargetLabel(state.currentTarget),
  }),
  ...rateReadouts("hitCountEngine", { hitCountRate: ["hits", "dartsThrown"] }),

  ...countReadouts("switchbladeEngine", {
    switchbladeTotal: "total",
    switchbladePasses: "passes",
  }),
  ...stateReadouts("switchbladeEngine", 1, {
    switchbladeRound: (state) => state.round,
  }),
  ...stateReadouts("switchbladeEngine", "", {
    switchbladeSlotLabel: (state) => boardTargetLabel(state.currentSlot),
  }),

  ...countReadouts("halveItEngine", {
    halveItTotal: "total",
    halveItPasses: "passes",
  }),
  ...stateReadouts("halveItEngine", 1, {
    halveItRound: (state) => state.round,
  }),
  ...rateReadouts("halveItEngine", { halveItRate: ["hits", "dartsThrown"] }),
  ...pathChipReadouts(
    "halveIt",
    HALVE_IT_PATH,
    (ctx) => ctx.halveItEngine?.state().targetIndex ?? 0,
  ),

  ...countReadouts("jdcChallengeEngine", {
    jdcChallengeTotal: "total",
    jdcChallengeLowNumbers: "lowNumbers",
    jdcChallengeDoubles: "doubles",
    jdcChallengeHighNumbers: "highNumbers",
  }),
  ...pathChipReadouts(
    "jdcChallenge",
    JDC_CHALLENGE_TARGETS,
    (ctx) => ctx.jdcChallengeEngine?.state().targetIndex ?? 0,
    JDC_CHIPS,
  ),

  ...countReadouts("bullUpEngine", {
    bullUpThrows: "throws",
    bullUpBullseyes: "bullseyes",
    bullUpBulls: "bulls",
  }),
  ...stateReadouts("bullUpEngine", "—", {
    bullUpLastResult: ({ lastTier }) =>
      lastTier ? BULL_TIER_LABELS[lastTier] : "—",
  }),
  ...rateReadouts(
    "bullUpEngine",
    {
      bullUpBullseyeRate: ["bullseyes", "throws"],
      bullUpBullRate: ["bulls", "throws"],
    },
    wholePercentageDisplay,
  ),

  ...countReadouts("bullRunEngine", {
    bullRunTotal: "total",
    bullRunBest: "bestTotal",
    bullRunResets: "resets",
  }),
  ...stateReadouts("bullRunEngine", "", {
    bullRunTargetLabel: () => boardTargetLabel({ kind: "BULL" }),
  }),
  /** Darts in either bull over darts thrown. */
  ...rateReadouts("bullRunEngine", { bullRunRate: ["hits", "dartsThrown"] }),
};
