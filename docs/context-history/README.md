# Context history entries

One file per change, the record `context-maintenance` step 2 writes. This is
what used to be the version entry at the top of `00-Context-Map-History.md`;
that file is frozen at 1.274.0 and keeps everything up to it.

Provenance only, never loaded by a task. Path references may name files since
renamed or deleted; nothing here is authority.

## Adding an entry

- File name: `YYYY-MM-DD-<slug>.md`, the date the change was made and a short
  lowercase, hyphenated slug (`2026-12-12-context-history-entry-files.md`). Pick a slug no
  other entry of that date uses.
- Content: one paragraph, as the old version entries read: what changed, the
  files and docs touched, and the decision it carries (its `D` id, or
  `[pending:<slug>]` until the bot numbers it on `main`, which rewrites the citation
  here too).
- No version number, no front matter. Order is the file name: date, then slug.

A new file never touches a line another PR touches, so entries cannot
conflict. `scripts/check-history-versions.sh` checks the names and fails any
new entry written into the frozen file.
