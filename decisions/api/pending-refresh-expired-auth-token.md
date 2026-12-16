---
id: pending
status: accepted
date: 2026-12-16
origin: contemporaneous
original-date:
tags: [api, auth, client, incident]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# The browser refreshes an expired Neon Auth JWT and retries a request the Worker rejected as UNAUTHORIZED

## Context and Problem Statement
Since the Neon Auth client moved to better-auth 1.7 on 2026-12-16, long games often failed to save while short ones saved. A 15-round Score training and a 20-round 121 failed. The home-screen app, resumed from the background, sent the owner to the login page, and that page then refused the login until the app was fully closed. Both point at an expired or stale login token held in the page's memory. The Worker API's bearer check rejects an expired JWT, and it rejects the opaque session token that a session carries when no `set-auth-jwt` reached it. `getAccessToken` used to send whatever token the cached session held, and `apiRequest` never retried writes.

## Decision Drivers
* A finished game must save after however long it took to play.
* A request the Worker rejected before running it changed nothing, so retrying it is safe.
* Don't send the owner to login while their cookie session is still valid.

## Considered Options
* A. Refresh the token in the browser: send a JWT only while it is valid, refetch the session past the client cache and request dedupe, then fall back to the JWT endpoint; retry an UNAUTHORIZED once with a forced refresh; confirm a missing session once more before redirecting to login
* B. Poll the session in the background with Better Auth's `refetchInterval`
* C. Make the Worker accept the opaque session token

## Decision Outcome
Chosen option: "A", because it fixes the token at the moment it is used, whatever made it stale, and it keeps the Worker's JWT-only check.

### Consequences
* Good, because a long game or a resumed app gets a fresh JWT instead of a failed save or a login redirect.
* Bad, because an UNAUTHORIZED write costs one extra round trip.
* Neutral, because writes are still never retried on other failures, and their idempotency keys stay at the call site.

### Confidence
Medium. The symptoms are time-based and match an expired token, but the production failure could not be observed from here.

### Revisit When
The Neon Auth client refreshes its JWT before expiry by itself.

### Confirmation
Tests cover the behaviour in three places:
- `app/tests/lib/client/auth/client.test.ts`: expired, opaque and missing tokens.
- `app/tests/lib/client/api/client.test.ts`: one retry after UNAUTHORIZED.
- `app/tests/stores/auth.store.test.ts`: a forced refetch before the login redirect.

## Pros and Cons of the Options
### B. Background polling
* Bad, because iOS suspends a home-screen app's timers, so the token can still be stale when the app resumes.
### C. Accept the opaque session token in the Worker
* Bad, because the middleware would need a Neon Auth round trip on every request, where today it verifies the JWT against cached JWKS.

## Evidence / More Information
* Owner reports in the incident thread on 2026-12-16: Score training 15 rounds and 121 with 20 attempts failed to save, short games saved, and the home-screen app was sent to login after resuming.
* Decided: 2026-12-16.
