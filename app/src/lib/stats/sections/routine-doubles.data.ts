import { fetchDoublesProgress } from "@client/api/statistics";
import {
  bestDoubles,
  dartsInVisit,
  doubleList,
  doublesDrift,
  doublesHero,
  missShares,
  preferredView,
} from "@lib/stats/doubles/routine-doubles-view";
import type { DoublesSort } from "@lib/types";
import type { DoublesProgress } from "@modules/types";

/** Figures of the loaded size; the cards show them as skeletons until the read lands. */
const PLACEHOLDER: DoublesProgress = {
  darts: 600,
  latest: { darts: 300, hits: 30, medianMm: 25, driftX: 0, driftY: 5 },
  previous: { darts: 300, hits: 30, medianMm: 26, driftX: 0, driftY: 5 },
  verdict: "SAME",
  doubles: [{ number: 16, darts: 80, hits: 10 }],
  misses: { inside: 45, outside: 45, other: 10 },
  byDart: [1, 2, 3].map((dartNumber) => ({ dartNumber, darts: 100, hits: 10 })),
  preferred: {
    attempts: 100,
    doubles: [
      { finish: 32, attempts: 30 },
      { finish: 40, attempts: 20 },
      { finish: 36, attempts: 10 },
    ],
  },
};

/** Alpine scope of the Routines tab's Doubles section: one read of the owner's doubles across every routine, and each card's text. */
export function routineDoublesSection() {
  return {
    loading: true,
    error: null as string | null,
    progress: PLACEHOLDER,
    open: false,
    sort: "rate" as DoublesSort,

    init() {
      void this.load();
    },

    async load() {
      this.loading = true;
      this.error = null;
      try {
        this.progress = await fetchDoublesProgress();
      } catch (cause) {
        this.error = cause instanceof Error ? cause.message : "load failed";
      } finally {
        this.loading = false;
      }
    },

    get hasDarts() {
      return this.progress.darts > 0;
    },

    get hero() {
      return doublesHero(this.progress);
    },

    get best() {
      return bestDoubles(this.progress);
    },

    get list() {
      return doubleList(this.progress, this.sort);
    },

    get preferred() {
      return preferredView(this.progress);
    },

    get drift() {
      return doublesDrift(this.progress);
    },

    get misses() {
      return missShares(this.progress);
    },

    get visit() {
      return dartsInVisit(this.progress);
    },
  };
}
