---
id: pending
status: accepted
date: 2026-12-16
origin: contemporaneous
original-date:
tags: [context-system, dependencies, auth, incident]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Roll the Neon Auth client back to 0.7.0-beta after login broke in production

## Context and Problem Statement
On 2026-12-16 the grouped Dependabot PR #1487 moved `@neondatabase/neon-js` from 0.7.0-beta to 0.8.0-beta. That brings `@neondatabase/auth` 0.6.0-beta and `better-auth` 1.7.6 (from 0.5.0-beta and 1.6.23). The same afternoon the owner could no longer log in from the iPhone home-screen app, and a finished game failed to save ("Could not save your game"), because every API call needs the Neon Auth JWT.

The failure could not be reproduced outside production: the Worker build, env loading (`@neon/env` 2), the session create, batch and complete services against a migrated and seeded Postgres, and the auth client's token refresh against a mocked server all pass. The only request difference between the two client versions is the `X-Neon-Client-Info` header, which now reports `betterAuthVersion: 1.7.6` to Neon Auth.

## Decision Drivers
* Login and saving are down in production; restore them first.
* The rollback must be small and reversible.

## Considered Options
* A. Pin `@neondatabase/neon-js` back to `^0.7.0-beta`
* B. Revert `@neon/env` 2 (#1491)
* C. Keep 0.8.0-beta and debug against production Neon Auth

## Decision Outcome
Chosen option: "A. Pin `@neondatabase/neon-js` back to `^0.7.0-beta`", because the auth client is the dependency on the login path that changed today, while `@neon/env` 2 was shown to load and resolve the same env in the built Worker.

### Consequences
* Good, because the login client returns to the version that worked before 2026-12-16.
* Bad, because the root cause is inferred from timing and the changed request, not reproduced; if login still fails after deploy, the cause is elsewhere.
* Neutral, because Dependabot will offer 0.8 again; decline it until the 0.8 login is verified on the home-screen app.

### Confidence
Medium — the timeline and the symptom point at the auth client; no production log was available.

### Revisit When
A newer `@neondatabase/neon-js` is offered, or production logs show another cause.

### Confirmation
`app/package.json` lists `@neondatabase/neon-js` `^0.7.0-beta`, and the lockfile resolves `@neondatabase/auth` 0.5.0-beta and `better-auth` 1.6.23.
