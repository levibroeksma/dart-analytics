---
id: pending
status: accepted
date: 2026-12-25
origin: contemporaneous
original-date:
tags: [api, email, cloudflare, privacy]
scope: repository
decision-makers: [owner, agent]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Bug reports go to the owner by email, are not stored, and stay off until switched on

## Context and Problem Statement
Other players will test the app. They need a way to report a defect with enough context to locate it. The owner wants each report by email through Cloudflare, and files the GitHub issue themself after judging it. The Cloudflare email setup was not done when the app side was built.

## Decision Drivers
* The owner judges a report before anything reaches GitHub.
* The repository is public, so no address may be in it.
* A deploy before the email setup must not change the app or fail.
* One tester must not be able to flood the mailbox.

## Considered Options
* Email through a Worker `send_email` binding, nothing stored, behind a build-time switch
* Store reports in the database and email a notice
* Create GitHub issues from the app

## Decision Outcome
Chosen option: "Email through a Worker `send_email` binding, nothing stored, behind a build-time switch", because it is what the owner asked for, and the switch lets the code ship before the Cloudflare setup.

`PUBLIC_BUG_REPORTS=on` builds the form and declares the email and rate-limit bindings; otherwise neither exists. Sender and recipient are Worker secrets. A rate-limit binding allows 3 reports a minute per player, and the error registry gains `RATE_LIMITED` (429, not retryable) for it.

### Consequences
* Good, because no table, migration or retention rule is needed for reports.
* Bad, because a report the mail service refuses is lost unless the tester presses "Try again".
* Bad, because switching on takes a new deploy, not only a setting.
* Neutral, because the limiter counts per Cloudflare location, so it is approximate.

### Confidence
Medium. The code is covered by tests with a stubbed binding; no real email has been sent yet.

### Revisit When
Reports get lost, or there are too many to handle by email.

### Confirmation
`app/tests/services/bug-report.service.test.ts`, `app/tests/pages/api/bug-reports/index.test.ts`, `app/tests/lib/bug-report/`.

## Pros and Cons of the Options
### Email through a Worker binding
* Good, because the recipient comes from a secret, so a request can never choose it.
* Bad, because it needs a domain onboarded to Cloudflare Email Service.
### Store and notify
* Good, because no report is lost.
* Bad, because it stores personal data and needs a screen or query to read it.
### GitHub issues from the app
* Bad, because the issues are public and the owner wants to judge first.

## Evidence / More Information
Spec: `docs/superpowers/specs/2026-12-25-bug-report-form-design.md`. Setup: `app/DEPLOYMENT.md` Phase 6. Decided: 2026-12-25.
