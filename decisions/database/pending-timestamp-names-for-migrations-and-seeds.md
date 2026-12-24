---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [database, migration, seed, naming, workflow]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# New migrations and seeds take a timestamp name instead of the next number

## Context and Problem Statement
Migrations, seeds and verification scripts had sequential 4-digit names. Parallel pull requests claimed the same next number, and each merge forced the others to renumber. In 1 month, 43 seeds and 3 migrations were added. Each new ruleset also edited the same capability seed, the same total and the same index in `database/README.md`.

## Decision Drivers
* Two open pull requests must not need the same line or the same number.
* An applied migration keeps its name, because dbmate reads the version from it.
* The capability proofs must stay as strong as they were.

## Considered Options
* Timestamp names: `YYYYMMDDHHMMSS_<slug>.sql`, in UTC
* A bot that numbers files on `main`, as for decision records
* Status quo: sequential numbers

## Decision Outcome
Chosen option: "Timestamp names", because it needs no coordination and never renames a file after the merge.

The parts of the decision:

* The numbered files are frozen: migrations end at `0058`, seeds at `0104`. Seed `0105` stays allowed for the 501 V3 pull request, which was open at the time.
* `npm run db:new` creates each new file. Its header states its purpose and replaces the per-file index in `database/README.md`.
* A new ruleset declares its capability rows in its own seed. `verification/0007` receives the expected rows from `capabilities.ts`, so no hand-kept list or total exists.
* A new row takes a literal UUIDv7 that the author generates once, not the next id in a range.

### Consequences
* Good, because a new ruleset edits no shared SQL file, count or index.
* Good, because the expected capability list has one source and cannot go stale.
* Bad, because an older timestamp can land after a newer one. Production order can then differ from the order on a fresh database. `03-Migrations.md` § "Migration Order" states how an author handles two files that change the same object.
* Bad, because `verification/0007` no longer runs with bare `psql`. It needs `npm run db:verify`.
* Neutral, because 2 name formats exist side by side. Every numbered name sorts before every timestamp.

### Confidence
High — dbmate 2.39.0 applied a mix of both formats in the correct order on SQLite, including an older timestamp after a newer one. CI applies the seeds and the verification script on Postgres 16.

### Revisit When
An order difference between production and a fresh database causes a defect, or dbmate changes how it sorts versions.

### Confirmation
`app/tests/scripts/sql-files.test.ts` checks the frozen range, the format, unique timestamps and the headers. `capability-seed-parity.test.ts` reads every seed. `capability-verification.itest.ts` proves on Postgres that the script fails on a missing row and on an extra row.

## Pros and Cons of the Options
### Timestamp names
* Good, because the author needs no knowledge of other open branches.
* Bad, because names are longer and the order can differ between environments.

### A bot that numbers files on `main`
* Good, because short sequential names stay.
* Bad, because a rename after the merge can race with a deploy that already applied the file.

### Status quo
* Good, because no work is needed.
* Bad, because each merge keeps forcing the other pull requests to renumber.

## Evidence / More Information
Design: `docs/superpowers/specs/2026-12-24-timestamped-migrations-seeds-design.md`. D0248 (seeds run twice) stays in force.
