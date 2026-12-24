Baseball Darts timed mode, playable as a routine step ([pending:baseball-v2-timed]):

- New ruleset version `BASEBALL_V2` (seed `20261224183516_baseball_v2_ruleset.sql`, with its 2 capability rows and one GAME exercise template). It is the solo timed mode alone. Nine innings and 1v1 stay on `BASEBALL_V1`.
- `baseball.engine.module.ts` serves both keys. A timed seat carries `games` (ended, completed, best) and starts its next game when inning 9 closes.
- It plays on the shared timed-run parts (`timed-run-duration.ts`, `timed-run-play.ts`, `restartOnEnd`, `TimedRunFields.astro`, which now takes optional `options` and `toggleHint`). The setup form offers Nine innings or Time. The play screen shows the clock, the game number and the best game. The results and the routine summary show the best game and the games completed.
- The routine step is `baseball.game-step.ts` (client and service) and `BaseballStep.astro`.
- `replay-presenters.ts` adds the game to a timed visit's cells. `derived-aims.module.ts` needs no change, because the reducer wraps.
- Docs: `docs/game-rules/rulesets/baseball-darts.md`, `10-Statistics/02-Replay.md` and the spec of 2026-12-24.
