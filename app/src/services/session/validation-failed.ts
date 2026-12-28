/** A `VALIDATION_FAILED` result carrying one reason. */
export function validationFailed(reason: string) {
  return {
    ok: false as const,
    code: "VALIDATION_FAILED" as const,
    details: { reason },
  };
}
