import type {
  DriftMarks,
  DriftRow,
  PictureBar,
  TrebleRow,
  TrebleShare,
} from "./types";

const SHARES: { key: keyof TrebleRow & string; label: string }[] = [
  { key: "treble", label: "Treble" },
  { key: "single", label: "Single" },
  { key: "left", label: "Left" },
  { key: "right", label: "Right" },
  { key: "other", label: "Other" },
];

const DRIFT_REACH_MM = 40;
const DRIFT_PAD = 2;

/** The treble card's split of one aim row, in table order; empty when the row has no shares. */
export function trebleShares(row: TrebleRow | undefined): TrebleShare[] {
  if (!row) return [];
  return SHARES.flatMap(({ key, label }) => {
    const share = row[key] as number | null;
    return share === null
      ? []
      : [{ key, label, percent: Math.round(share * 1000) / 10 }];
  });
}

/**
 * The mean dart of a drift row in a `size`-wide square: the centre is the aim,
 * the edge is `DRIFT_REACH_MM` away; +x is right, +y is low. The spread circle
 * is kept inside the picture. Null without a mean.
 */
export function driftMarks(
  row: DriftRow | undefined,
  size: number,
): DriftMarks | null {
  if (!row || row.meanDx === null || row.meanDy === null) return null;
  const half = size / 2;
  const scale = half / DRIFT_REACH_MM;
  return {
    x: half + row.meanDx * scale,
    y: half + row.meanDy * scale,
    r: Math.min(half - DRIFT_PAD, (row.spread ?? 0) * scale),
  };
}

/** Bars scaled so the largest value is `maxHeight`; a leading `D` is dropped from the label. Empty when every value is null or zero. */
export function pictureBars(
  items: { label: string; value: number | null }[],
  maxHeight: number,
): PictureBar[] {
  const max = Math.max(0, ...items.map((item) => item.value ?? 0));
  if (max === 0) return [];
  return items.map((item) => ({
    label: item.label.replace(/^D/, ""),
    height: ((item.value ?? 0) / max) * maxHeight,
    on: item.value === max,
  }));
}

/** A 0–1 rate as an SVG dash on a circle with `pathLength` 100. */
export function ringDash(rate: number | null): string {
  return `${rate === null ? 0 : Math.round(rate * 1000) / 10} 100`;
}
