<!--
Default pull request description for dart-analytics.
Fill each section; delete a section only when it is genuinely N/A.
Authority for the architecture checklist below:
docs/architecture/03-Engineering-Workflow.md (Review Checklist / Definition of Done).
The checkbox list is inlined here so every PR prefills it.
-->

## Summary

<!-- What changed and why, in 2-4 sentences. Link the spec / plan / decisions/ entry if one exists. -->

## Changes

<!-- The concrete changes, grouped by area (database / API / frontend / docs). -->

-

## Architectural decisions

<!-- New or changed decisions this PR introduces. Write a
     decisions/<domain>/pending-<slug>.md record for each (see DECISIONS.md);
     the bot numbers it once the other checks are green. Delete this section if there are none. -->

-

## Verification

<!-- How you validated the change. Paste the relevant output. Typical checks:
     - scripts/check-context-map.sh (docs/context changes)
     - scripts/check-astro-class-composition.sh (Astro class:list / cn() gate)
     - tests
     - scripts/fallow-gate.sh (app/ changes — stale type validation; wraps npx fallow)
     - replay / API / SQL verification where applicable -->

## Architecture checklist

<!-- Architecture checklist derived from 03-Engineering-Workflow.md
     (Review Checklist / Definition of Done). Confirm each or mark N/A. -->

- [ ] Preserves architectural principles and ownership boundaries
- [ ] Introduces no duplicated data or business logic
- [ ] Follows naming conventions (`v_*`, `idx_*`, `fk_*`, `uq_*`, `chk_*`)
- [ ] Preserves replayability
- [ ] Completed gameplay remains immutable (corrections create new records)
- [ ] Statistics remain derived — no persisted stats
- [ ] Documentation updated (context map, affected docs)
- [ ] A `decisions/<domain>/pending-<slug>.md` record was written (numbered by the bot once the other checks are green) if an architectural decision was made

## Notes

<!-- Anything reviewers should know: deferrals, follow-ups, known cosmetic issues. -->
