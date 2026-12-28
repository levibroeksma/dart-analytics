import { aimDriftBuckets } from "@modules/stats/sections/aim-drift.module";
import { bustRateBuckets } from "@modules/stats/sections/bust-rate.module";
import { checkoutPathBuckets } from "@modules/stats/sections/checkout-path.module";
import { checkoutRateBuckets } from "@modules/stats/sections/checkout-rate.module";
import { doubleAccuracyBuckets } from "@modules/stats/sections/double-accuracy.module";
import { doublePerformanceBuckets } from "@modules/stats/sections/double-performance.module";
import { doublePreferenceBuckets } from "@modules/stats/sections/double-preference.module";
import { ladderProgressBuckets } from "@modules/stats/sections/ladder-progress.module";
import { largeTargetAccuracyBuckets } from "@modules/stats/sections/large-target-accuracy.module";
import { legStatsBuckets } from "@modules/stats/sections/leg-stats.module";
import { setupSuccessBuckets } from "@modules/stats/sections/setup-success.module";
import { aimHandler, foldHandler } from "@services/statistics/section-folds";
import type { SectionId } from "@lib/types";
import type { SectionHandler } from "@services/types";

/** The sections folded from a 501 session's darts, which only ever run at the `server` site. */
export const X01_HANDLERS = {
  "ladder-progress": { server: foldHandler(ladderProgressBuckets) },
  "checkout-rate": { server: foldHandler(checkoutRateBuckets) },
  "double-performance": { server: foldHandler(doublePerformanceBuckets) },
  "large-target-accuracy": { server: aimHandler(largeTargetAccuracyBuckets) },
  "aim-drift": { server: aimHandler(aimDriftBuckets) },
  "double-accuracy": { server: aimHandler(doubleAccuracyBuckets) },
  "double-preference": { server: aimHandler(doublePreferenceBuckets) },
  "setup-success": { server: aimHandler(setupSuccessBuckets) },
  "checkout-path": { server: foldHandler(checkoutPathBuckets) },
  "bust-rate": { server: foldHandler(bustRateBuckets) },
  "leg-stats": { server: foldHandler(legStatsBuckets) },
} satisfies Partial<Record<SectionId, { server: SectionHandler }>>;
