import type { SeatFact } from "@lib/types";
import type { EngineFacts, SessionProgress } from "@modules/types";
import { SUMMARIZERS } from "./progress/progress-registry";

/** A fact log with nothing recorded — the server's view of a session it has not replayed. */
export const EMPTY_FACTS: EngineFacts = { stages: [], turns: [] };

function isSeatedConfig(config: unknown): config is { seats: SeatFact[] } {
  if (typeof config !== "object" || config === null) return false;
  const { seats } = config as { seats?: unknown };
  return Array.isArray(seats) && seats.length > 0;
}

/**
 * Folds a session's facts into its active-session card progress (`detail`
 * plus an optional headline value). Pure and isomorphic: the server passes
 * `EMPTY_FACTS`, the client its live turns. Returns null for a ruleset with
 * no summarizer, a missing or seatless config, or any fold that throws.
 */
export function summarizeProgress(
  rulesetVersionKey: string,
  config: unknown,
  facts: EngineFacts,
): SessionProgress | null {
  const summarize = Object.hasOwn(SUMMARIZERS, rulesetVersionKey)
    ? SUMMARIZERS[rulesetVersionKey]
    : undefined;
  if (!summarize || !isSeatedConfig(config)) return null;
  try {
    return summarize(config as never, facts);
  } catch {
    return null;
  }
}
