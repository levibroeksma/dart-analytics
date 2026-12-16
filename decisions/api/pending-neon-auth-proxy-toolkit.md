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

# The /api/auth proxy forwards through Neon's own proxy toolkit

## Context and Problem Statement
D0172 routes browser auth traffic through a same-origin `/api/auth` proxy so the session cookie is first-party in the iOS home-screen app. The proxy was hand-written: it forwarded every browser header and cookie, kept upstream `Set-Cookie` attributes apart from `Domain` and `SameSite`, and never told Neon Auth that the request came through a proxy.

On 2026-12-16 `@neondatabase/neon-js` went from 0.7.0-beta to 0.8.0-beta (#1487), and then to 0.9.0-beta (#1498). That brought `@neondatabase/auth` 0.6–0.7 and `better-auth` 1.7.6. The client now reports its Better Auth version to Neon Auth. The same day, login from the home-screen app stopped working, and so did saving games, which needs the login JWT. The owner chose to stay on the latest client and follow its current guidance rather than roll it back.

Since 0.6, `@neondatabase/auth` ships a server toolkit, `@neondatabase/auth/server`, re-exported as `@neondatabase/neon-js/auth/server`, for proxies in frameworks it has no adapter for. Compared with the hand-written proxy, its forwarding differs in four ways:
- it forwards only an allowlist of headers and the Neon Auth cookies
- it sends `Origin` and the `x-neon-auth-middleware: true` proxy marker
- it strips `Partitioned` from cookies
- it forces `Secure` and `SameSite=Lax` on cookies

## Decision Drivers
* Keep the latest Neon Auth client.
* Follow Neon's documented proxy behaviour instead of maintaining our own.
* The Worker API authenticates with the `set-auth-jwt` JWT, so `get-session` must always reach Neon Auth.

## Considered Options
* A. Upstream call through the toolkit's `handleAuthRequest`, with cookies rewritten by the toolkit's `parseSetCookies` / `serializeSetCookie` as its own proxy does
* B. The toolkit's full `handleAuthProxyRequest`
* C. Roll the client back to 0.7.0-beta

## Decision Outcome
Chosen option: "A", because it adopts Neon's forwarding and cookie rules without the toolkit's session-data cookie cache. In option B, `get-session` is answered from a signed cookie that carries no `set-auth-jwt`, which would leave the Worker API without a token. B would also need a new `NEON_AUTH_COOKIE_SECRET` Worker secret. The owner rejected C.

### Consequences
* Good, because the proxy now matches what Neon Auth expects from a proxied request, and Neon maintains the header and cookie rules.
* Bad, because `@neondatabase/auth/server` is beta and may change in a minor version; the route tests pin the behaviour we rely on.
* Neutral, because nothing new needs configuring.

### Confidence
Medium. The production failure could not be reproduced outside production. The changes follow Neon's documented proxy, and they close real gaps: `Partitioned` cookies, the missing proxy marker, and over-forwarded cookies.

### Revisit When
`@neondatabase/auth/server` leaves beta, or Neon ships an Astro or Cloudflare adapter.

### Confirmation
`app/tests/pages/api/auth/[...path].test.ts` covers four behaviours:
- `Partitioned` is stripped
- the proxy marker is sent
- only Neon Auth cookies are forwarded
- `get-session` always reaches upstream with its JWT

## Pros and Cons of the Options
### B. The toolkit's full handleAuthProxyRequest
* Bad, because a cached `get-session` returns no `set-auth-jwt`, so the browser would send the opaque session token and the Worker API would answer 401.
* Bad, because it needs a new `NEON_AUTH_COOKIE_SECRET` Worker secret.
### C. Roll the client back to 0.7.0-beta
* Bad, because the owner wants the latest client, and #1498 already moved `main` to 0.9.0-beta.

## Evidence / More Information
* `@neondatabase/auth` 0.7.0-beta `BUILDING-AN-ADAPTER.md` and `README.md` § Server toolkit.
* Incident thread and the closed rollback PR #1504.
* Owner rejected the rollback and asked to follow the new best practice on 2026-12-16. Decided: 2026-12-16.
