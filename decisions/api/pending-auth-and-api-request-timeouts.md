---
id: pending
status: accepted
date: 2026-12-18
origin: contemporaneous
original-date:
tags: [api, auth, client, ios]
scope: repository
decision-makers: [agent]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Auth and API requests time out, and the session is not refetched on focus

## Context and Problem Statement
After the move to `@neon/auth` 0.9 (better-auth 1.7.30) on 2026-12-16, the owner reported that in the iOS home-screen app, abandoning a game after leaving the app in the background for about 30 minutes left the button loading forever. Better Auth's client refetches the session whenever the page becomes visible (`refetchOnWindowFocus`, default on). On iOS the app resumes before its network does, so that request can stall. The Neon Auth adapter shares one in-flight request between callers and has no timeout, so every later `getSession()` in `getAccessToken` (D0605) waits on the stalled one, and so does every API call. `fetch` in `apiRequest` had no timeout either.

## Decision Drivers
* A button that starts a request always ends in a result or an error.
* D0605's on-demand token refresh stays the only refresh path.
* No change to the Worker.

## Considered Options
* Turn off the client's refetch on focus, and give every auth and API request a timeout (auth 8 s, raced where the request cannot be aborted; API 20 s, aborted)
* Timeouts only
* Clear the adapter's in-flight map on `visibilitychange`

## Decision Outcome
Chosen option: "Turn off the refetch on focus, and give every request a timeout", because the refetch is what stalls on resume, and the timeouts cover any other request the suspension catches.

### Consequences
* Good, because a stalled request becomes SERVICE_UNAVAILABLE or a retried token fetch instead of a spinner that never stops.
* Bad, because a write that times out may still have reached the server; the player sees an error and retries, and the write's idempotency key or a status check absorbs the repeat.
* Neutral, because `authStore` and pages read the session on load, not on focus.

### Confidence
Medium. The stall is inferred from the libraries' code (`session-refresh.mjs`, `InFlightRequestManager`) and the owner's report; it was not reproduced on a device.

### Revisit When
The Neon Auth client times out or cancels its own requests.

### Confirmation
`app/tests/lib/client/auth/client.test.ts` ("authClient", "never answers" cases), `app/tests/lib/client/api/client.test.ts` ("never answers"), `app/tests/lib/client/timeout.test.ts`.

## Pros and Cons of the Options
### Refetch off and timeouts
* Good, because it removes the cause and bounds every wait.
* Bad, because a session change in another tab is no longer picked up on focus.
### Timeouts only
* Good, because it is the smallest change.
* Bad, because every resume would still start a refetch that may stall, costing a timeout on the next request.
### Clear the in-flight map on resume
* Bad, because it reaches into the adapter's internals, which are not exported.

## Evidence / More Information
Owner report in the data-loading thread, 2026-12-18. Narrows D0605's token path; D0605's chosen option is unchanged. Decided: 2026-12-18.
