/** What the last attempt added, signed; a dash before the first one. */
export function signedPoints(points: number | null | undefined): string {
  if (points === undefined || points === null) return "—";
  return points > 0 ? `+${points}` : String(points);
}

/** How the last attempt ended, as a tick or a cross; a dash before the first one. */
export function checkoutMark(
  last: "CHECKOUT" | "FAILED" | boolean | null | undefined,
): string {
  if (last === null || last === undefined) return "—";
  return last === "CHECKOUT" || last === true ? "✓" : "✗";
}
