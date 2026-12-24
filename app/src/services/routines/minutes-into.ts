/** Writes a step's minutes into the duration keys every timed ruleset shares. */
export function minutesInto(
  config: Record<string, unknown>,
  minutes: number,
): void {
  config.duration_type = "MINUTES";
  config.duration_value = minutes;
}
