---
id: pending
status: accepted
date: 2026-12-26
origin: contemporaneous
original-date:
tags: [api, auth, neon, password]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# A forgotten password is reset with a mailed code, not a link

## Context and Problem Statement
The app had no way to change or recover a password. Players use it as an iOS home-screen app, which has its own storage container, separate from Safari. Neon Auth (Better Auth) offers a reset by link and a reset by one-time code.

## Decision Drivers
* The player ends signed in, inside the home-screen app.
* No new Worker route, table or stored secret.
* The page must not tell whether an address has an account.

## Considered Options
* A. A mailed 6-digit code, typed into the login card.
* B. A mailed link to a reset page.
* C. No reset in the app; the owner resets by hand.

## Decision Outcome
Chosen option: "A", because a link opens Safari, where the new session does not reach the home-screen app. The code step sets the new password and signs in with it. Changing a known password signs other devices out, and Neon's `revoke_sessions_on_password_reset` is on for `main`, so a reset signs out every device.

### Consequences
* Good, because the whole flow stays on one screen and iOS can fill in the code.
* Good, because the existing `/api/auth` proxy carries all three calls.
* Bad, because a session setting now lives only in the Neon console.
* Bad, because mails come from Neon's shared, rate-limited sender until a custom SMTP provider is set up.
* Neutral, because the address and send time are kept in `localStorage` for 10 minutes, so an app closed while reading the mail reopens on the code step.

### Confidence
High for the flow, which ran in a browser against a local Better Auth server through the real proxy handler. Medium for mail delivery, which has not been tried against Neon.

### Revisit When
Codes arrive late or not at all, or sign-up opens to people outside the owner's circle.

### Confirmation
`app/tests/lib/auth/login.data.test.ts`, `password-change.data.test.ts`, `password-failure.test.ts`, `pending-reset.test.ts` and `app/tests/lib/client/auth/password.test.ts`.

## Pros and Cons of the Options
### B. Mailed link
* Good, because there is nothing to type.
* Bad, because it leaves the home-screen app, and it needs a new public route.

### C. No reset in the app
* Good, because there is nothing to build.
* Bad, because every forgotten password needs the owner.

## Evidence / More Information
Decided: 2026-12-26. Spec: `docs/superpowers/specs/2026-12-26-password-change-and-reset-design.md`. Neon docs: Auth guides "Password reset", "Email OTP" and "User management". Builds on [D0172](D0172-neon-auth-traffic-proxied-same-origin.md).
