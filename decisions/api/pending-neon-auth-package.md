---
id: pending
status: accepted
date: 2026-12-16
origin: contemporaneous
original-date:
tags: [api, auth, neon, dependencies, incident]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Neon Auth comes from @neon/auth, not the @neondatabase beta packages

## Context and Problem Statement

Since the 2026-12-16 dependency updates, long games fail to save in the iOS home-screen app with `unexpected_failure`: the Neon Auth client's code for a login-token request that threw. The app used `@neondatabase/neon-js` 0.9.0-beta, which pulled `@neondatabase/auth` 0.7.0-beta, better-auth 1.7.6 and a second, nested auth package with invalid peer ranges (`npm ls`). Neon's official agent skill (`neon-auth`, managed-auth reference) names `@neon/auth` (auth only) or `@neon/neon-js` as the packages, and `authClient.token()` as the JWT call. `@neon/auth` 0.9.0 is a stable release on better-auth ~1.7.16.

## Decision Drivers

- Follow Neon's current, documented client for Managed Better Auth.
- One consistent better-auth version in the tree.
- No change to the auth flow itself (same `createAuthClient`, `handleAuthRequest`, cookie helpers).

## Considered Options

- A. Replace `@neondatabase/neon-js` with `@neon/auth` 0.9.0.
- B. Move to `@neon/neon-js` 0.10.x (combined SDK).
- C. Stay on the `@neondatabase` beta line.

## Decision Outcome

Chosen option: A. The app only uses the auth client and the server proxy helpers, so the auth-only package is enough. `@neon/auth/server` exports the same `handleAuthRequest`, `parseSetCookies` and `serializeSetCookie`.

### Consequences

- 204 packages drop out of the tree; better-auth resolves once, at 1.7.30.
- Imports move from `@neondatabase/neon-js/auth[/server]` to `@neon/auth[/server]`.

### Confidence

Medium. The package move follows Neon's guidance and cleans the tree, but the save failure was not reproduced with a real session, so it is not proven to be the cause. The retry and error text from the same PR remain the fallback and the diagnostic.

### Revisit When

A save still fails with an auth error code after this ships, or `@neon/auth` changes its client or server exports.

### Confirmation

A 15+ minute game saves from the home-screen app; unit tests, `tsc` and `astro build` pass.

## Pros and Cons of the Options

### B. `@neon/neon-js` 0.10.x

Good, it is also official. Bad, it adds the Data API client the app does not use.

### C. Stay on the beta line

Good, no change. Bad, the line is no longer what Neon documents, and its tree has invalid peer ranges.

## Evidence / More Information

Decided: 2026-12-16. Sources: neondatabase/agent-skills `skills/neon-auth/SKILL.md` and `references/managed-auth.md`; `npm view @neon/auth` (0.9.0, better-auth ~1.7.16); Neon MCP: no incidents, the user's auth session valid until 2026-12-23 at the time of the failed save. Builds on [D0604](D0604-neon-auth-proxy-toolkit.md).
