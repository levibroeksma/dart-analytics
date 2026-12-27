/** One tick under a `RangeSlider`, as a 0–1 track position. */
export type SliderTick = { fraction: number; major: boolean };

/** One `LegBars` pill: a leg already won, or one still to win. */
export type LegBarState = "won" | "open";

/** A dart slot's outcome in the visit strip; `value` is a filled dart carrying a label. */
export type PreviewStatus = "hit" | "miss" | "value" | "empty";

/** One visit-strip column; `next` marks the dart about to be thrown. */
export type PreviewColumn = {
  status: PreviewStatus;
  next: boolean;
  label?: string;
};

/** The ring armed on the Cricket / Tactics tap input. */
export type TapRing = "SINGLE" | "DOUBLE" | "TREBLE";

/** A ring key's label on that input. */
export type RingKey = "S" | "D" | "T";

/** Where a games-list row's dart is in its hover and throw sequence. */
export type CardThrowPhase = "rest" | "hover" | "wind" | "throw" | "reset";

/** Seams `cardThrow()` takes so navigation, motion preference and timers can be faked. */
export type CardThrowDeps = {
  navigate?: (href: string) => void;
  reducedMotion?: () => boolean;
  schedule?: (fn: () => void, ms: number) => void;
};

/** One numbered board segment as `DartBoard.astro` draws it: its tone, the SVG path of each ring, and where its number sits. */
export type BoardSegment = {
  tone: "dark" | "light";
  singleBig: string;
  singleSmall: string;
  treble: string;
  double: string;
  labelX: string;
  labelY: string;
  label: string;
};

/** A pager slot: a 1-based page number, or an ellipsis standing for the pages it hides. */
export type PageItem = number | "…";

/** What a seat card holds beside its score: stat tiles, a table, or mark rows. */
export type ScoreboardContent = "tiles" | "table" | "marks";

/**
 * How a page is laid out on a tablet, set on `AppLayout` or `BaseLayout`.
 * Any value turns on the `tablet:` classes.
 * - `true`: nothing more; the page sets its own type sizes
 * - `"text"`: small text one step larger (`tablet-type`)
 * - `"wide"`: as `"text"`, and the page starts from its `phone-wide:` layout
 * - `"play"`: larger figures for a play page, and `phone-wide:` in landscape
 */
export type TabletLayout = boolean | "text" | "wide" | "play";
