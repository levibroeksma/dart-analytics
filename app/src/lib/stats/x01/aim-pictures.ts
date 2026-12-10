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

const DRIFT_MIN_REACH_MM = 20;
const DRIFT_RING_MM = 10;
const DRIFT_PAD = 3;
const DRIFT_ARC_GAP = 0.25;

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

/** Every segment of the treble split at zero: the split of a row without darts, so its bar and legend keep their place. */
export function emptyShares(): TrebleShare[] {
  return SHARES.map(({ key, label }) => ({ key, label, percent: 0 }));
}

const round = (value: number) => Math.round(value * 100) / 100;

function circlePath(x: number, y: number, r: number): string {
  const R = round(r);
  return `M${round(x - r)} ${round(y)} a${R} ${R} 0 1 0 ${round(2 * r)} 0 a${R} ${R} 0 1 0 ${round(-2 * r)} 0`;
}

function spreadArcs(x: number, y: number, r: number): string {
  const at = (angle: number) =>
    `${round(x + r * Math.cos(angle))} ${round(y + r * Math.sin(angle))}`;
  return [0, 1, 2, 3]
    .map((quarter) => {
      const from = (quarter * Math.PI) / 2 + DRIFT_ARC_GAP;
      const to = ((quarter + 1) * Math.PI) / 2 - DRIFT_ARC_GAP;
      return `M${at(from)} A${round(r)} ${round(r)} 0 0 1 ${at(to)}`;
    })
    .join(" ");
}

function openCross(x: number, y: number, r: number): string {
  const gap = Math.max(3, r * 0.18);
  const tick = Math.max(4, r * 0.28);
  return [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
    .map(
      ([dx, dy]) =>
        `M${round(x + dx! * gap)} ${round(y + dy! * gap)} L${round(x + dx! * (gap + tick))} ${round(y + dy! * (gap + tick))}`,
    )
    .join(" ");
}

/**
 * The drift picture of a row in a `size`-wide square: the centre is the aim,
 * +x is right and +y is low. The target's reach grows in 10 mm steps from
 * `DRIFT_MIN_REACH_MM` until the mean plus its spread fits, so the reticle
 * never leaves the disc. Null without a mean.
 */
export function driftMarks(
  row: DriftRow | undefined,
  size: number,
): DriftMarks | null {
  if (!row || row.meanDx === null || row.meanDy === null) return null;
  const half = size / 2;
  const spread = row.spread ?? 0;
  const reach = Math.max(
    DRIFT_MIN_REACH_MM,
    Math.ceil((Math.hypot(row.meanDx, row.meanDy) + spread) / DRIFT_RING_MM) *
      DRIFT_RING_MM,
  );
  const scale = (half - DRIFT_PAD) / reach;
  const x = half + row.meanDx * scale;
  const y = half + row.meanDy * scale;
  const r = spread * scale;
  const rings: string[] = [];
  for (let mm = DRIFT_RING_MM; mm < reach; mm += DRIFT_RING_MM)
    rings.push(circlePath(half, half, mm * scale));
  return {
    x: round(x),
    y: round(y),
    r: round(r),
    reach,
    rings: rings.join(" "),
    arcs: spreadArcs(x, y, r),
    cross: openCross(x, y, r),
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
