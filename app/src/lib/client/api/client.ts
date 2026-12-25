import { getAccessToken } from "@client/auth/client";
import { timeoutSignal } from "@client/timeout";
import { bugReportsEnabled } from "@lib/bug-report/enabled";
import { recordApiError } from "@lib/bug-report/trail";
import type { ApiFailure, ApiResult } from "./types";

const UNAUTHORIZED: ApiFailure = {
  ok: false,
  requestId: "",
  error: {
    code: "UNAUTHORIZED",
    message: "Authentication required",
    retryable: false,
  },
};

const MAX_GET_RETRIES = 2;

/**
 * A request that has not answered by then fails as SERVICE_UNAVAILABLE. On
 * iOS a request sent as the home-screen app resumes can stall forever; the
 * caller would otherwise wait on it with its spinner up.
 */
const REQUEST_TIMEOUT_MS = 20_000;
const RETRY_BASE_MS = 200;

function serviceUnavailable(status?: number): ApiFailure {
  return {
    ok: false,
    requestId: "",
    error: {
      code: "SERVICE_UNAVAILABLE",
      message: "Service temporarily unavailable",
      retryable: true,
      ...(status === undefined ? {} : { details: { status } }),
    },
  };
}

function isEnvelope<T>(value: unknown): value is ApiResult<T> {
  return typeof value === "object" && value !== null && "ok" in value;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Performs a single fetch attempt and normalizes any transport or parse
 * failure, a timeout included, into a retryable SERVICE_UNAVAILABLE envelope instead of throwing.
 */
async function attempt<T>(
  path: string,
  init: RequestInit,
  headers: Headers,
): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers,
      signal: init.signal ?? timeoutSignal(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return serviceUnavailable();
  }
  if (response.status === 204) {
    return {
      ok: true,
      data: null as T,
      requestId: response.headers.get("X-Request-Id") ?? "",
    };
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return serviceUnavailable(response.status);
  }
  if (!isEnvelope<T>(body)) return serviceUnavailable(response.status);
  return body;
}

function requestHeaders(init: RequestInit, token: string): Headers {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return headers;
}

function isUnauthorized<T>(result: ApiResult<T>): boolean {
  return !result.ok && result.error.code === "UNAUTHORIZED";
}

async function attemptWithBackoff<T>(
  path: string,
  init: RequestInit,
  headers: Headers,
): Promise<ApiResult<T>> {
  const method = (init.method ?? "GET").toUpperCase();
  const maxAttempts = method === "GET" ? MAX_GET_RETRIES + 1 : 1;

  let result = await attempt<T>(path, init, headers);
  for (let i = 1; i < maxAttempts; i++) {
    if (result.ok || !result.error.retryable) break;
    await sleep(RETRY_BASE_MS * i);
    result = await attempt<T>(path, init, headers);
  }
  return result;
}

async function authenticatedRequest<T>(
  path: string,
  init: RequestInit,
): Promise<ApiResult<T>> {
  const token = await getAccessToken();
  if (!token) return UNAUTHORIZED;

  const result = await attemptWithBackoff<T>(
    path,
    init,
    requestHeaders(init, token),
  );
  if (!isUnauthorized(result)) return result;

  const refreshed = await getAccessToken({ forceRefresh: true });
  if (!refreshed) return result;
  return attemptWithBackoff<T>(path, init, requestHeaders(init, refreshed));
}

/**
 * Authenticated JSON request against the Worker API. Always resolves to an
 * ApiResult — transport/parse failures become a retryable SERVICE_UNAVAILABLE
 * failure. GET requests (idempotent) retry with backoff on retryable failures;
 * writes are never auto-retried (they own idempotency keys at the call site).
 * A server UNAUTHORIZED is retried once, any method, with a force-refreshed
 * token: the Worker rejected the request before running it, so nothing was
 * written. While bug reports are on, a final failure is remembered for the
 * next report, except a failure to send the report itself.
 */
export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<ApiResult<T>> {
  const result = await authenticatedRequest<T>(path, init);
  if (bugReportsEnabled && !result.ok && path !== "/api/bug-reports") {
    recordApiError({
      code: result.error.code,
      method: (init.method ?? "GET").toUpperCase(),
      path,
      requestId: result.requestId,
    });
  }
  return result;
}
