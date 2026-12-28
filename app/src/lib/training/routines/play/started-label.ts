/** The day something started, as "24 Dec"; blank without a usable date. */
export function startedDateLabel(startedAt: string | null | undefined): string {
  if (!startedAt) return "";
  const started = new Date(startedAt);
  return Number.isNaN(started.getTime())
    ? ""
    : started.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
