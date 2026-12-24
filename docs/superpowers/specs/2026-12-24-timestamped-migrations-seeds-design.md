# Timestamp names for migrations and seeds — design

This spec is for the builder who removes the shared conflict points from new database files. The owner approved the direction. Each remaining choice below states its reason.

## Intent

Parallel pull requests claim the same next seed number and edit the same total and index. Every landing PR forces the others to renumber. A new migration, seed or ruleset must need no number, no shared total and no shared index edit.

## Goals and non-goals

- Goal: new files in `database/migrations/`, `database/seeds/` and `database/verification/` are named `YYYYMMDDHHMMSS_<slug>.sql`, in UTC.
- Goal: a new ruleset declares its capability rows in its own seed.
- Goal: the capability proofs keep their strength without a hand-kept list.
- Non-goal: a rename of an existing file, a schema change, a change in ruleset behaviour.
- Anti-goal: `main` turns red because PR 1583 (`0105`) lands before or after this work.

## Proof before the change

dbmate 2.39.0 reads the version from the text before the first `_` and sorts versions as strings. A run on a throwaway SQLite database applied `0001`, `0057`, `0058` and `20270110120000` in that order. It then applied `0059` and `20270105120000`, which are older than the newest applied version. `status` reported 0 pending. The proof did not use Postgres.

dbmate's `--strict` option refuses an older version. The repository does not use the option and must not add it.

## Approaches

| Approach | Trade-off |
| --- | --- |
| **A. Timestamp names (chosen by the owner)** | No coordination. The order on production can differ from a fresh database. |
| B. A bot numbers files on `main`, as for decisions | Short names stay. A bot commit changes a file name that a deploy may already have applied. |
| C. Keep sequential numbers | No work. Every parallel PR keeps colliding. |

For the capability list in `verification/0007`:

| Approach | Trade-off |
| --- | --- |
| **A. The runner sends the list from `capabilities.ts` (chosen)** | No copy exists, so none can go stale. The script needs `npm run db:verify`, not bare `psql`. |
| B. Generate the SQL file and commit it | `psql -f` keeps working. Parallel PRs still conflict on the generated lines. |

## Rules

1. The numbered range is frozen: migrations end at `0058`, seeds and verification scripts end at `0105`. `0105` is on PR 1583. Seeds may end at `0104` or `0105`, so either landing order is green.
2. The gap and duplicate checks stay for the numbered range. `0024` stays the only retired seed number.
3. A new name has a real UTC date and time and a lower-case slug. Its timestamp is unique in its directory.
4. The header of a new file names the file itself and has a `Purpose:` with text. This replaces the seed index and the verification table in `database/README.md`. Numbered files are exempt, because some have no such header.
5. A new timestamped migration needs no section in `03-Migrations.md` and no range edit.
6. A new row takes a literal UUIDv7 that the author generates once. `scripts/check-seed-ids.sh` stays the duplicate guard.
7. `npm run db:new -- <migration|seed|verification> <slug>` creates the file with its header and prints fresh ids. It reuses `generateId()`.

## Capabilities

`seeds/0007` is closed to new rulesets. The parity test reads the `INSERT INTO ruleset_version_capabilities` statement of every seed. It compares the sorted list, duplicates included, with `RULESET_CAPABILITIES`.

`verify-db.ts` puts a `set_config` call before the script, in the same message. `verification/0007` reads the setting into a temporary table and derives the count from it. The 4 proofs stay. 1 check is new: an empty list is a FAIL. Without the runner the script stops with an error, so a missing list cannot pass. An integration test runs the script on the Postgres of CI.

## Known limit

An older timestamp can land after a newer one. Production then applies the files in landing order, and a fresh database applies them in name order. The difference matters only when both files change the same object, for example the same view.

The author handles it before the merge: update the branch from `main`. If a file on `main` with a later timestamp touches the same object, give the unmerged file a new timestamp and base its content on the file on `main`. A file that a shared database has applied keeps its name.

## Left out

- `verification/0047_exercise_type_seed_checks.sql` keeps its shared list. Only new exercise types touch it.
- `seeds/0042_catalog_tags.sql` is generated. A conflict there is solved with `npm run tags:generate`.
