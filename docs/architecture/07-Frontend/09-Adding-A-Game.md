<!--
status: canonical
scope: the file fan-out a new game requires, and the shapes it must reuse
read-when: adding a game, or changing anything a game is wired into
updated: 2026-12-27
-->

# Adding a Game

A game is 26 files across 9 trees. Six of them are **shared registries** — a
game wired into five of the six does not fail, it goes quiet. This page is the
list; `scripts/check-game-wiring.sh` is the gate that holds it.

**Killer** is the `SHARED`-stage shell exemplar for a player-chosen config value (seat numbers) carried through the starter step and Play Again (`killer-setup.data.ts`, D505).

**Follow the Leader** is the exemplar for play-pad buttons over the shell's `visitActions` (Stop after a match, a Keep/Set prompt) (`follow-the-leader-play.data.ts`, D510).

**Prisoner** is the exemplar for an ANALYTICS-only game: its card is absent under Recreational (`games-visibility.ts` filters on the capture-mode pair), and its setup, play data and results helpers are board-only (`prisoner-play.data.ts`).

**Reference exemplar: Bob's 27.** When a step below says "copy the existing
shape", copy Bob's 27's — `bobs27-setup.data.ts`, `bobs27.validator.ts`,
`bobs27.engine.module.ts`. One named game, so "copy an existing game" has one
answer instead of eight. Its engine is a `DartGameSpec` bound to the shell in
`modules/game/dart-engine-shell.module.ts`, and its rules are a `TrackRules`
record over the Track kernel (`modules/game/track-kernel.module.ts`), with a
projection back to its own seat state. A single-stage dart engine copies that
shape, not a hand-written class. A game in another kernel family copies only
the shell half (see §Pick the kernel first).

## Two slugs, and why

| Slug | Where it appears | Shanghai | 121 |
| ---- | ---------------- | -------- | --- |
| **Route slug** — the game's real name | `pages/games/<slug>/`, the `href` in `games-visibility.ts` | `shanghai` | `121` |
| **Code slug** — its spelled-out form | `lib/game/<slug>-*.data.ts`, `services/rulesets/<slug>/` | `shanghai` | `one-twenty-one` |

They are identical for every game whose name starts with a letter, and they
differ for every game whose name starts with a digit — because a route should
read as the game's real name and a TypeScript identifier cannot start with a
digit. This is forced, not sloppy. Do not "fix" it by renaming either side.

The ruleset version key follows the route slug, quoted where it must be:
`"121_V1"`, `"501_V1"`.

## Pick the kernel first

Before any file below: the rules file's `Kernel:` header names the game's
rule-kernel family (`04-Architecture-patterns.md` Pattern 18 §Rule-kernel
families), and the engine gets a row in `scripts/engine-kernels.txt`. A
game whose family has a built kernel is a kernel-config mapper, not a
hand-written reducer. `HAND_WRITTEN` needs the fit rule's justification.

## Engine-only PR (kernel-bound)

A game landing engine-first, screens in a second PR, trips five things no
other page records:

- **`Current version:`** stays `none (V1 in design)` until the screens ship;
  `check-game-rules.sh` accepts only that or `V<n> (shipped YYYY-MM-DD)`.
- **`Game type:`** the rules file header (`Game type: \`ACE\``) feeds tag
  generation; without it `npm run tags:generate` skips the game.
- **Config and snapshot types** live in `lib/game/rulesets/types.ts`, not the
  engine module; config keys are snake_case.
- **Seeds take a timestamp and fresh ids.** `npm run db:new -- seed <slug>`
  names the file and prints UUIDv7 values to paste as literals. Never take a
  next number or a next id: parallel branches would claim the same one.
  `check-seed-ids.sh` fails a reused id, which `ON CONFLICT DO NOTHING` would
  otherwise drop without an error. (2026-12-24, D0650)
- **`createThreeDartValidator` caps nothing per turn.** Add a darts-per-turn
  assertion by composing it (below) when the engine closes a visit at a count.

A dart's intent is a ring when the aim is one ring, a number alone when any
ring of that number counts (Snooker Darts' called colour; migration `0056`),
or nothing (both null). `engine-dart-facts-api.test.ts` fails any engine whose
darts the API refuses, and a new engine joins it automatically.

Run `bash scripts/check-dupes.sh` in the engine task, not the last one: it
is not a pre-commit gate, and a clone group forces a refactor of the shared
kernel plus covering test edits (`check-test-coverage.sh`).

## Screens PR (kernel-bound)

The second PR of an engine-first game is the previous game's screens commit
with the names changed. `git show --stat c097cae` (Fives) lists every file it
touched; `bash scripts/scaffold-game-screens.sh <Pascal> <code-slug> <route-slug>`
writes the nine screen files from it (it does not touch the shared registries
or the tests below).

A game seats two players on screen: setup seats one guest or bot
(`lib/game/guest-list.ts`) and the play screen draws two seats
(`SplitScoreboard.astro`), whatever the engine takes. A 2+ seat game ships 1v1,
and its rules file records `Three or four seats | Deferred | 2+ | Blocked on: …`
with the wording `fives.md` uses.

## The touch list

Rows marked **shared** are files that already exist and that every game edits.
Rows marked *engine-only skips* are the ones a ruleset with an engine but no
page legitimately has none of.

### `app/src/lib/game/`

| File | What goes in it |
| ---- | --------------- |
| `<code-slug>-setup.data.ts` | A `createPresetSetupController` call. *Engine-only skips.* |
| `<code-slug>-play.data.ts` | The game's own play controller — genuinely per-game, no shared factory. *Engine-only skips.* Adding a second `rulesetVersionKey` to an existing engine module requires updating this file's resume/replay logic to reference every registered version, not just the first one shipped — enforced by `scripts/check-game-engines.sh`'s "Resumable ruleset version wiring" section. |
| `types.ts` | **shared** — the play context; the setup context is a one-line alias of `PresetSetupContext` |

### `app/src/lib/game/rulesets/`

| File | What goes in it |
| ---- | --------------- |
| `types.ts` | **shared** — the game's Zod config schema |
| `capabilities.ts` | **shared** — the ruleset key and its capture/input mode pairs |
| `games-visibility.ts` | **shared** — the card: key, `href`, title, caption. *Engine-only skips:* a ruleset joins this list only once its `href` resolves. A variation of an existing game gets no card of its own: it is a setting on that game's setup, as Nine Lives is on Around the Clock D0681 (2026-12-27). |

### `app/src/modules/game/`

| File | What goes in it |
| ---- | --------------- |
| `<code-slug>.engine.module.ts` | The engine + its `registerEngineFactory` call (`04-Architecture-patterns.md` Pattern 18) |
| `types.ts` | **shared** — engine options, recorded-visit shapes |

### `app/src/services/rulesets/`

| File | What goes in it |
| ---- | --------------- |
| `<code-slug>/<code-slug>.validator.ts` | For a three-dart game: a `createThreeDartValidator` call. Otherwise its own validator. |
| `registry.ts` | **shared** — ruleset key → validator. Must land in the **same commit** as the engine (`scripts/check-game-engines.sh` rejects one without the other). |

### `app/src/components/layout/games/`

| File | What goes in it |
| ---- | --------------- |
| `setup/<Game>SetupForm.astro` | The setup form. *Engine-only skips.* |
| `interfaces/<Game>.astro` | The play-screen interface: a `SeatedPlayScreen` call (tiles as `Expr`s; input stack in the default slot) (it has a solo layout, so solo games use it too) unless the game needs its own board, as Cricket and Tactics do for the marks board. *Engine-only skips.* |
| `result-modals/<Game>Results.astro` | The results modal. *Engine-only skips.* |

Check the play screen in portrait and at 667 by 375 px: the `phone-wide:` layout comes with `SeatedPlayScreen`, but a `rows` table or `between` bar of its own has to fit it (2026-12-26) D0673.

Check `08-Component-Inventory.md` before hand-rolling markup — `SeatedPlayScreen`, `GameSetupPage`, `SetupShell`,
`UserSection`, `InfoSection`, `SettingSectionShell`, `Toggle`, `DurationField` already exist.

Setup form shape (2026-11-09):

1. `InfoSection` always folds; it has no `open` prop, and `scripts/check-astro-conventions.sh` fails any caller that passes one (D0601).
2. Order: `UserSection`, then the rules `InfoSection`, then `SettingSectionShell`; `scripts/check-astro-conventions.sh` fails a form whose rules card sits below its settings (#1493, 2026-12-16).
3. A choice between named modes (Classic / Easy, Rounds / Time) is a horizontal `Toggle` under a `SettingLabel`; `Switch` is for one on/off option (checkout hints, Odds first).
4. The settings card holds only what a player can change. A fixed value is a row of `rules.facts` in the rules card, never a read-only settings row [pending:score-race-settings].
5. A number in a range is a `RangeSlider`, not a `Stepper` [pending:score-race-settings].
6. A guest game's form is a `LockedSetupForm` with its controls in the default slot (`ToggleSetting`, `RangeSlider`), each bound to `settings.<key>`.

Settings travel as one object: the controller takes `settings`, the defaults from `lib/game/rulesets/default-settings.ts`, exposes them as `settings`, and sends every one as an override at Start. The defaults play the game's first version, so the engine lays a stored config over them to read any version. A new option on a shipped game is a new ruleset version (its live schema is `.strict()`); the play page names it as `settingsVersionKey`, which Play Again resends in full.

### `app/src/pages/games/<route-slug>/`

| File | What goes in it |
| ---- | --------------- |
| `<route-slug>/setup/index.astro` | `<GameSetupPage title="<Game>" x-data="<codeSlug>Setup()">` wrapping the setup form. *Engine-only skips.* |
| `<route-slug>/play/index.astro` | Mounts `x-data="<codeSlug>Play()"` on `<GameLayout>` with `gameSubtitleExpr="subtitle()"`, so header expressions resolve in the play scope (D432). *Engine-only skips.* |

### `app/src/lib/client/alpine/`

| File | What goes in it |
| ---- | --------------- |
| `register-route-data.ts` | **shared** — the import and the `Alpine.data(…)` call for both controllers. *Engine-only skips.* A page whose controller is missing here renders, and the controller is simply undefined. |

### `app/tests/`

| File | What it covers |
| ---- | -------------- |
| `modules/game/<code-slug>.engine.module.test.ts` | The engine |
| `services/rulesets/<code-slug>/<code-slug>.validator.test.ts` | The validator |
| `lib/game/<code-slug>-setup.data.test.ts` | Setup. *Engine-only skips.* |
| `lib/game/<code-slug>-play.data.test.ts` | Play. *Engine-only skips.* |
| `app/tests/lib/game/rulesets/capabilities.test.ts` | **shared** |
| `app/tests/lib/game/rulesets/games-visibility.test.ts` | **shared**: the key joins each list the card appears in (all cards, ANALYTICS-capable, grouped). *Engine-only skips.* |
| `app/tests/lib/client/alpine/register-route-data.test.ts` | **shared** — the two controllers in its registration list. *Engine-only skips.* |
| `app/tests/lib/game/support/factories.ts` | **shared** — the two controllers in `FACTORIES`; then `cd app && npx vitest run tests/lib/game -u` writes their `factory-surface` snapshot. *Engine-only skips.* |

### Docs owed

| File | What goes in it |
| ---- | --------------- |
| `00-File-Inventory.md` | Rows for the data files, the components and the two pages; none for a SQL file |
| `07-Frontend/08-Component-Inventory.md` | A row for each new input component |
| `docs/context-history/YYYY-MM-DD-<slug>.md` | The history entry, one new file; `check-history-versions.sh` checks the name |
| `docs/game-rules/rulesets/<game>.md` | `Current version: V1 (shipped YYYY-MM-DD)`, the `Blocked on:` row for seats |

### `database/`

| File | What goes in it |
| ---- | --------------- |
| `seeds/<timestamp>_<slug>_game_engine_reference.sql` | The game type, ruleset version, its capability rows, configuration template |
| `verification/<timestamp>_<slug>_checks.sql` | Only for behaviour that `verification/0007` does not prove |

No shared SQL file needs a hand edit: `verification/0007` reads the triples from
`capabilities.ts`, and `npm run tags:generate` regenerates `seeds/0042`. On a merge
conflict in `seeds/0042`, run the generator again.

New schema means a new migration; applied migrations are never edited. Full procedure: `05-Database/10-Database-Agent-Guide.md`
§"Add a new game type".

## Two shapes to reuse, and who opts out

### `createPresetSetupController` (`lib/game/setup-controller.ts`)

Four facts and a call:

```ts
export function bobs27Setup() {
  return createPresetSetupController<Bobs27SetupContext>({
    gameTypeKey: "BOBS27",
    rulesetVersionKey: "BOBS27_V1",
    playHref: "/games/bobs27/play",
    label: "Bob's 27",
  });
}
```

One optional seam, `configOverrides(ctx)`, whose return value is spread over
the preset configuration before `toSnapshot` **and** sent as `createSession`'s
`config.overrides`. Singles and Doubles Training use it for `order_mode` /
`target_order`; nothing else needs it.

`label` is copy, not a key — it reads `Bob's 27`, not `BOBS27`.

**Opted out: `501`, `121`, Score Training, and TUOD.** `501` and Score
Training keep their own pre-steps (preset selection, leg counts, a custom
starting score with clamping, a duration clamp), then call
`startPresetSession`. `121` and TUOD also keep their own pre-steps (a
guest-forced format, a duration clamp). Routing them through the factory would
need one hook per branch, which is the factory dissolving into its callers.
TUOD opts out for a further reason: the factory assumes exactly one seeded
preset per game (`this.presets[0]`), and TUOD seeds two — 10 Rounds and 10
Minutes — the player must pick between. All four keep hand-written
controllers and hand-written `*SetupContext` types. This is a decision, not an
oversight: do not migrate them, and do not conclude from them that the factory
is optional for a new preset-driven game.

Every preset setup, factory-built or hand-written, ends in
`startPresetSession(ctx, spec)` (`lib/game/setup-controller.ts`): it owns the
loading flag, the config snapshot, the create-session call, the
`SESSION_ALREADY_ACTIVE` retry and the error message. A hand-written `start`
does its own pre-steps, then calls it with the ruleset key and optional
`overrides`. Do not re-write that body. Score Training and TUOD also spread
`durationSetupData` (`lib/game/duration-setup.data.ts`) for the ROUNDS/MINUTES
state; 121 keeps its own because its default and guest lock are TARGET (D519).

Opting out of the factory does not opt out of `createSetupSession`
(`lib/game/setup-session.ts`). Every setup controller, factory-built or
hand-written, spreads `...createSetupSession({ gameTypeKey, playHref })` for
the modal, alert and guest/bot chooser state and for `reconcile`,
`retryReconciliation`, `continueSession`, `abandonSession`, `removeGuest` and
`removeBot`; its `*SetupContext` type is `SetupSessionContext & { … }`. A new
hand-written controller must do the same, because `GameSetupPage` reads
those fields.

### `createThreeDartValidator` (`services/rulesets/three-dart.validator.ts`)

Three facts and a call:

```ts
export const bobs27Validator: RulesetValidator = createThreeDartValidator({
  label: "Bob's 27",
  configSchema: Bobs27Config,
  dartlessIssue: (clientKey) =>
    `turn ${clientKey} must carry dart rows — every Bob's 27 visit is exactly 3 darts, hit or miss, never a dartless total`,
});
```

It asserts what the five three-dart games share: the mode pair is
`RECREATIONAL + DETAILED_DARTS` or `ANALYTICS + VISUAL_BOARD`; every turn
carries at least one dart row; scores are non-negative under keypad capture;
coordinates re-derive under visual board.

`dartlessIssue` is required rather than defaulted because the message is a
fact about the game — Around the Clock's visit can legitimately end early on a
BULL hit, and its message says so.

A game needing more than these assertions **composes**: call the builder, then
wrap the returned method. It does not fork the file.

QUICK_SCORE-shaped games (`501`, `121`, Score Training, TUOD) use
`quick-score.validator.ts` instead.

## What the gate checks, and what it cannot

`scripts/check-game-wiring.sh` walks every key in `registry.ts` and checks the
validator file, the capability declaration, and — for a game that renders a
card — both data files, both pages, and both Alpine registrations. For a game
absent from `games-visibility.ts` it checks the opposite: that none of those
exist, so a half-wired game fails whichever half it fell on.

It cannot check that anyone read this page, that a page renders, or that a
setup form binds the right fields. It catches one specific failure that no
test catches, because every game's tests only ever exercise that game: a
shared registry left half-edited.

**The gate runs pre-commit, on every commit, not just the final one.** The
touch list above cannot be split into sequential per-file commits (setup
controller in one commit, play controller in the next, wiring last) — the
first such commit already fails `check-game-wiring.sh` because the game is
half-wired at that point in history. Land the full touch list in one commit,
or hold every task's changes uncommitted until wiring is complete.
