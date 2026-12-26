/** How a hero verdict is coloured. */
export type VerdictTone = "good" | "bad" | "neutral";

/** The hero of a skill section; `total` counts every dart, `comparison` is `null` until two full groups of darts exist. */
export type SkillHero = {
  total: string;
  scope: string;
  rate: string;
  verdict: string;
  tone: VerdictTone;
  comparison: {
    distanceLabel: string;
    distance: string;
    change: string;
    previousRate: string;
    previousDistance: string;
    marker: number | null;
    sentence: string;
  } | null;
  untilComparison: { count: string; width: number; sentence: string } | null;
};

/** What a skill's hero calls its measure: the tile label, the sentence's "Judged on …" and what the darts are thrown at. */
export type SkillWording = {
  distanceLabel: string;
  judgedOn: string;
  targets: string;
};

/** One share of a whole, as text and as a bar width in percent. */
export type SkillShare = { name: string; share: string; width: number };

/** One dart of the visit; `best` marks the dart with the highest hit rate. */
export type DartInVisit = {
  name: string;
  rate: string;
  width: number;
  best: boolean;
};

/** One number, double or treble of the Drift card. `track` places a segment's marker in percent between its two neighbours; `point` places a bed's in millimetres off the centre. */
export type SwitchingDriftRow = {
  name: string;
  rate: string;
  detail: string;
  text: string;
  track: { marker: number; left: string; right: string } | null;
  point: { x: number; y: number } | null;
};

/** The Full visits card: the share with three hits, and the visits per number of hits from three down to none. */
export type FullVisitsView = {
  rate: string;
  detail: string;
  rows: { name: string; visits: number; width: number }[];
};

/** One figure of the Random Targets card. */
export type RandomTargetsFigure = {
  label: string;
  rate: string;
  detail: string;
};

/** The trebles among the latest segment hits. */
export type LandedTrebles = { count: string; detail: string };
