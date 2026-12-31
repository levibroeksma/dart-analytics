import { fetchStatisticsOverview } from "@client/api/statistics";
import type { ProfileSnapshotContext, ProfileStats } from "@lib/types";

const NUMBER = new Intl.NumberFormat("en-US");

/** `1 game`, `18,342 darts`. */
function counted(value: number, noun: string): string {
  return `${NUMBER.format(value)} ${noun}${value === 1 ? "" : "s"}`;
}

/** `412 games · 18,342 darts · 61h 20m`; dashes for `null` (not loaded, or the load failed). */
export function formatStatsLine(stats: ProfileStats | null): string {
  if (stats === null) return "— games · — darts · —";
  const { games, darts, minutes } = stats;
  const hours = Math.floor(minutes / 60);
  return `${counted(games, "game")} · ${counted(darts, "dart")} · ${hours}h ${minutes % 60}m`;
}

/** Upper-case first letters of the first two words; blank → `""`. */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

/** The caller's career totals, or `null` when the read fails. */
async function fetchProfileStats(): Promise<ProfileStats | null> {
  try {
    const overview = await fetchStatisticsOverview();
    return {
      games: overview.totalGamesPlayed,
      darts: overview.totalDartsThrown,
      minutes: Math.floor(overview.totalPlayTimeSeconds / 60),
    };
  } catch {
    return null;
  }
}

/**
 * Profile identity stats. `init()` reads `GET /api/statistics/overview`, the
 * read behind Home's career tiles; `loading` holds until it settles.
 */
export function profileSnapshot(): ProfileSnapshotContext {
  return {
    loading: true,
    statsLine: formatStatsLine(null),
    initials,

    async init(this: ProfileSnapshotContext) {
      this.statsLine = formatStatsLine(await fetchProfileStats());
      this.loading = false;
    },
  };
}
