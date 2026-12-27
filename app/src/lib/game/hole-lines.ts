/** Holes on one line of a round's result, and the lines of a round of twenty. */
const HOLES_PER_LINE = 5;
const LINES = 4;

/**
 * A golf round's hole scores as four result lines of five holes: hole 1 to 5
 * on the first, 16 to 20 on the last. `scores` start at `firstHole`; a line
 * without a played hole reads `—`.
 */
export function holeLines(
  scores: readonly number[],
  firstHole: number,
  label: (score: number) => string,
): string[] {
  return Array.from({ length: LINES }, (_, line) => {
    const start = line * HOLES_PER_LINE + 1 - firstHole;
    const played = scores.slice(
      Math.max(0, start),
      Math.max(0, start + HOLES_PER_LINE),
    );
    return played.length > 0 ? played.map(label).join(" ") : "—";
  });
}
