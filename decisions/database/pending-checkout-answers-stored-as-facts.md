---
id: pending
status: accepted
date: 2026-12-28
origin: contemporaneous
original-date:
tags: [training, trivia, checkout-trivia, persistence]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Checkout answers are stored as facts and reviews are derived

## Context and Problem Statement
Checkout Trivia kept nothing between sessions (D0261, D0689). The owner wants routes to come instantly during a match and approved three ways to practise: a quiz with the answer right away, a speed round, and a weak spots review that brings each checkout back at growing gaps. The review needs to know what was answered before, on every device.

## Decision Drivers
* Store what happened, derive what it means.
* The review rules (gaps, what counts as slow) will be tuned; old answers must follow the new rules.
* An answer given without a connection must not be lost.

## Considered Options
* One append-only table of answers, with the review derived in the service
* One row per player and checkout, holding its gap and next day
* Answers on the device only

## Decision Outcome
Chosen option: "One append-only table of answers, with the review derived in the service", because it stores only facts and lets the rules change without a migration.

### Consequences
* Good, because the server and the page fold answers with the same pure functions.
* Good, because the unique key on player and moment makes a resent batch harmless.
* Bad, because every review read folds up to 400 days of answers.
* Bad, because the day an answer counts for follows the time zone of the reader, so travelling can move it by a day.
* Neutral, because Checkout Trivia stays outside `game_types` and sessions; Quick Subtract still stores nothing.

### Confidence
Medium: the owner approved saving the answers; the gaps of 3, 7, 14 and 30 days are not yet tried in practice.

### Revisit When
The review read becomes slow, or a second trivia tool wants its answers saved.

### Confirmation
`app/tests/lib/training/trivia/checkout-progress.test.ts` pins the review rules; the `checkout_answers_checks` verification script pins the constraints.

## Pros and Cons of the Options
### One append-only table of answers, with the review derived in the service
* Good, because it follows the repository's principle and keeps the response times for later statistics.
* Bad, because the table grows with every answer.

### One row per player and checkout, holding its gap and next day
* Good, because the read is at most 130 rows.
* Bad, because it stores a derived value, and a changed rule cannot be applied to the past.

### Answers on the device only
* Good, because it needs no schema.
* Bad, because progress is lost with the browser's storage and differs per device.

## Evidence / More Information
Decided: 2026-12-28

* Owner approval in the project thread: the design "Checkout Routes.html" in the Darts Analytics Screens artifact, with "Answers are saved to your account, with one new database table."
* Builds on D0689, whose "Revisit When" named persistence.
