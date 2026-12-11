import { MIN_TARGET_SAMPLE } from "@lib/stats/constants";
import {
  formatDelta,
  formatPointDelta,
  formatRate,
} from "@lib/stats/x01/format";
import type {
  AceMeasure,
  Ratio,
  TileTone,
  TonedTile,
  TrackTile,
} from "@lib/types";

/** Every measure in `measures` read off `current` and `previous`; every `previous` is `null` with no preceding period. */
export function compareMeasures<K extends string, M>(
  measures: Record<K, (m: M) => Ratio>,
  current: M,
  previous: M | null,
): Record<K, AceMeasure> {
  const entries = Object.entries<(m: M) => Ratio>(measures).map(
    ([key, read]) => [
      key,
      {
        current: read(current),
        previous: previous === null ? null : read(previous),
      },
    ],
  );
  return Object.fromEntries(entries) as Record<K, AceMeasure>;
}

const rateOf = (ratio: Ratio): number => ratio.part / ratio.whole;

/** Why a measure shows no change — no preceding period, or either period below `MIN_TARGET_SAMPLE` — else `null`. */
function blockedDetail(measure: AceMeasure): string | null {
  const { current, previous } = measure;
  if (previous === null) return "No earlier period";
  if (current.whole < MIN_TARGET_SAMPLE || previous.whole < MIN_TARGET_SAMPLE)
    return "No comparison yet";
  return null;
}

function changeDetail(measure: AceMeasure): string {
  const blocked = blockedDetail(measure);
  if (blocked !== null) return blocked;
  const points = (rateOf(measure.current) - rateOf(measure.previous!)) * 100;
  return `${formatPointDelta(points)} vs previous period`;
}

function signedMean(change: number, decimals: number): string {
  const text = Math.abs(change).toFixed(decimals);
  if (Number(text) === 0) return `±${text}`;
  return `${change > 0 ? "+" : "-"}${text}`;
}

/** A tile for one ratio measure: its current rate (after `prefix`) and its change in points against the preceding period once both reach `MIN_TARGET_SAMPLE`; `empty` as the detail when the current period has none. */
export function ratioTile(
  title: string,
  measure: AceMeasure,
  empty: string,
  prefix = "",
): TrackTile {
  if (measure.current.whole === 0)
    return { title, value: formatRate(null), detail: empty };
  return {
    title,
    value: `${prefix}${formatRate(rateOf(measure.current))}`,
    detail: changeDetail(measure),
  };
}

/** A tile for one mean measure: its current `part / whole` to `decimals`, and its signed change under `ratioTile`'s floor and earlier-period rules; `empty` as the detail when the current period has none. */
export function meanTile(
  title: string,
  measure: AceMeasure,
  empty: string,
  decimals: number,
): TrackTile {
  if (measure.current.whole === 0) return { title, value: "—", detail: empty };
  const blocked = blockedDetail(measure);
  const change =
    rateOf(measure.current) - rateOf(measure.previous ?? measure.current);
  return {
    title,
    value: rateOf(measure.current).toFixed(decimals),
    detail: blocked ?? `${signedMean(change, decimals)} vs previous period`,
  };
}

const CHANGE = /^([+\-±])(.*) vs previous period$/;

/** `tile` with its change coloured by direction: a rise is `good` when `better` is `higher`, a fall when it is `lower`; `neutral` for no change, a change that rounds to zero, or no comparison. */
export function withTone(
  tile: TrackTile,
  better: "higher" | "lower",
): TonedTile {
  const match = CHANGE.exec(tile.detail);
  if (match === null) return { ...tile, tone: "neutral", change: null };
  const [, sign, amount] = match;
  if (sign === "±" || parseFloat(amount!) === 0)
    return { ...tile, tone: "neutral", change: `±${amount}` };
  const rose = sign === "+";
  const tone: TileTone = rose === (better === "higher") ? "good" : "bad";
  return { ...tile, tone, change: `${rose ? "▲" : "▼"} ${amount}` };
}

/** An average as a one-decimal tile with its percent change against the previous period, coloured by direction: "No earlier period" without one, "No comparison yet" without a delta. */
export function averageTile(
  title: string,
  value: number | null,
  delta: number | null,
  hasPrevious: boolean,
  better: "higher" | "lower",
): TonedTile {
  const detail = !hasPrevious
    ? "No earlier period"
    : delta === null
      ? "No comparison yet"
      : `${formatDelta(delta)} vs previous period`;
  return withTone(
    { title, value: value === null ? "—" : value.toFixed(1), detail },
    better,
  );
}
