# Around the Clock V5 — implementation plan

Spec: `docs/superpowers/specs/2026-12-24-around-the-clock-v5-design.md`. Every task is test-first: write the failing test, build, run `npx vitest run <file>` from `app/`.

1. **Config.** `lib/game/rulesets/types.ts`, `refinement-contract.ts`. Produces `AroundTheClockV5Config`, its snapshot and contract. Test: every allowed and refused combination of the spec.
2. **Targets and paths.** `modules/game/board-progression.module.ts`, `types.ts`. Produces `trebleNumbersPath`, board-order `clockPath`, the `OUTER_BULL` target. Path length: 21 targets for the clock, 20 targets plus the tiebreak bull for Three in a Bed, 13 targets for the Dragon.
3. **Engine.** `modules/game/around-the-clock.engine.module.ts`, `track-policies.ts`. Produces V5 rules, match endings and `createAroundTheClockV5Engine`. V1 to V3 goldens stay unchanged.
4. **Registration.** Capabilities, seat cap (2 seats), stats tags, validator, registry, seed `20261224161255_around_the_clock_v5_ruleset.sql` with its 2 capability rows.
5. **Stats.** Session progress, derived aims, heatmap keys, replay presenter, config-sensitive fields.
6. **Setup and play.** Options data, setup controller and form, play controller, results.
7. **Docs.** Rules file, decision record, inventories, endpoint contracts, component inventory, context history.
8. **Gates.** `run-all-gates`, `validate-app`, then a draft PR.
