/** Opacity of the bars a series does not highlight. */
export const DIMMED_BAR_ALPHA = 0.35;

/**
 * `rgb(r, g, b)` or `rgba(r, g, b, a)` at the given alpha; any other color
 * string is returned unchanged.
 */
export function withAlpha(color: string, alpha: number): string {
  const match = color.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  return match
    ? `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${alpha})`
    : color;
}
