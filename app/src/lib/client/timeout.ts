/**
 * An AbortSignal that aborts with a `TimeoutError` after `ms`. Built from a
 * controller and a timer rather than `AbortSignal.timeout`, which older iOS
 * WebKit lacks.
 */
export function timeoutSignal(ms: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(
    () => controller.abort(new DOMException("Timed out", "TimeoutError")),
    ms,
  );
  return controller.signal;
}

/**
 * `promise`, or a rejection with a `TimeoutError` once `ms` pass first. The
 * underlying work is not cancelled; use it where a request cannot be aborted.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new DOMException("Timed out", "TimeoutError")),
      ms,
    );
  });
  try {
    return await Promise.race([promise, expired]);
  } finally {
    clearTimeout(timer);
  }
}
