import { fetchSwitchingProgress } from "@client/api/statistics";
import { dartsInVisit } from "@lib/stats/skills/skill-view";
import {
  dartTargetsNote,
  fullVisits,
  HIT_RULES,
  landedTrebles,
  randomTargetsFigures,
  switchingDrift,
  switchingHero,
} from "@lib/stats/skills/switching-view";
import type {
  DartInVisit,
  FullVisitsView,
  LandedTrebles,
  RandomTargetsFigure,
  SkillHero,
  SwitchingDriftRow,
} from "@lib/types";
import type {
  SwitchingAim,
  SwitchingAimProgress,
  SwitchingProgress,
} from "@modules/types";
import { skillSection } from "./skill-section.data";

/** How many targets the Drift card shows before it is opened. */
const CLOSED_ROWS = 3;

const GROUP = { darts: 300, hits: 150, medianMm: 15, trebles: 15 };

const PLACEHOLDER_AIM: SwitchingAimProgress = {
  darts: 600,
  latest: GROUP,
  previous: GROUP,
  verdict: "SAME",
  byDart: [20, 19, 18].map((target, index) => ({
    dartNumber: index + 1,
    darts: 200,
    hits: 100,
    target,
  })),
  beds: [20, 19, 18].map((number) => ({
    number,
    darts: 200,
    hits: 100,
    drift: { x: 3, y: 0 },
    sides: {
      left: { number: 5, misses: 50 },
      right: { number: 1, misses: 50 },
    },
  })),
  visits: [50, 50, 50, 50],
};

/** Figures of the loaded size; the cards show them as skeletons until the read lands. */
const PLACEHOLDER: SwitchingProgress = {
  segment: PLACEHOLDER_AIM,
  double: PLACEHOLDER_AIM,
  treble: PLACEHOLDER_AIM,
  randomTargets: {
    single: { darts: 0, hits: 0 },
    bull: { darts: 0, hits: 0 },
    visits: 0,
    fullVisits: 0,
  },
};

/** Alpine scope of the Routines tab's Switching section: one read of the owner's switching across every routine, and each card's text for the picked aim. */
export function routineSwitchingSection() {
  return {
    ...skillSection<SwitchingProgress>(fetchSwitchingProgress, PLACEHOLDER),
    aim: "segment" as SwitchingAim,
    open: false,

    get current(): SwitchingAimProgress {
      return this.progress[this.aim];
    },

    get hasDarts(): boolean {
      return this.current.darts > 0;
    },

    get hero(): SkillHero {
      return switchingHero(this.current, this.aim);
    },

    get rule(): string {
      return HIT_RULES[this.aim];
    },

    get trebles(): LandedTrebles | null {
      return landedTrebles(this.current, this.aim);
    },

    get visit(): DartInVisit[] {
      return dartsInVisit(this.current.byDart);
    },

    get visitNote(): string | null {
      return dartTargetsNote(this.current, this.aim);
    },

    get driftTitle(): string {
      return this.aim === "segment"
        ? "Drift per number"
        : `Drift per ${this.aim}`;
    },

    get drift(): Record<"first" | "rest", SwitchingDriftRow[]> {
      const rows = switchingDrift(this.current, this.aim);
      return {
        first: rows.slice(0, CLOSED_ROWS),
        rest: rows.slice(CLOSED_ROWS),
      };
    },

    get fullVisits(): FullVisitsView | null {
      return fullVisits(this.current);
    },

    get randomTargets(): RandomTargetsFigure[] {
      return randomTargetsFigures(this.progress.randomTargets);
    },
  };
}
