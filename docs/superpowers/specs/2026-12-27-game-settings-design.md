# Game settings instead of fixed rows: design

The owner asked on 2026-12-27 that no setup page shows a fixed value: a value is a setting, or it lives in the rules card. The screens were drawn for 35 games ("Game Settings.html" in the Screens artifact) and approved the same day.

## Intent

A player can choose the values a game used to fix. An unchanged setup plays as before.

## Goals and non-goals

- Goal: every option on the approved screens, one new ruleset version per game that gains one.
- Goal: sessions stored under earlier versions resume, replay and play again unchanged.
- Goal: the rules files describe the shipped versions.
- Non-goal: a variant that needs a new play screen or whose rule is unclear (Draw Poker and chips, best-of series, handicap modes, a custom Noughts and Crosses grid, High and Low's low phase, Handly Cup, Radar).
- Anti-goal: an edit of a live schema, a migration, or a stored statistic.

## Rules for every game

| Topic | Decision |
| --- | --- |
| Settings card | Only what a player can change |
| Rules card | The fixed values as rows, then the text |
| Control | Two or three named choices: `Toggle`. On or off: `Switch`. A number in a range: `RangeSlider` |
| Default | The rule of the game's first version |
| Version | A new option is a new key: `<GAME>_V2`, `BULL_500_V3`. Poker Darts, Bowling Darts and Aces gain no key, only the move of their fixed rows |
| Card, stats | The game card and the statistics keep the first key; every version shares the `game_types` row |

## How a setting travels

`default-settings.ts` holds a game's defaults in the snapshot's camelCase. The setup controller copies them to `settings`, the form binds `settings.<key>`, and Start sends all of them as snake_case overrides on the existing preset. A form control writes strings, so a setting whose default is a number is read back as a number. The engine lays the stored config over the defaults, so one fold reads every version. The play page lists the first version and the settings version; Play Again repeats the version that was played, with every setting.

## Persistence

No game changes its capture mode, stage type or turn and dart mapping: every option is a fact of the configuration snapshot, and the fold reads it. Extra rounds are further visits in the same stage; a Blackjack round is the next visit of every seat.

## Order of work

One pull request per group of the games page: the score races with Bull 500 and Neighbours, last one standing, claim the board, sports night. The exact options per game are the `Config & presets` and `### Settings` sections of its rules file.

## Score races, Bull 500 and Neighbours

| Game | Settings (default first) |
| --- | --- |
| Bull 500 V3 | target 500, 300, 1000; live number 20, 19, 19 and 20; the V2 clock |
| Neighbours V2 | bulls: extra throws, picks only |
| Ace V2 | rounds 3 to 12 (8); equal totals: shared win, extra round |
| Fives V2 | target 51, 61, 101; finish exactly, reach or pass; dart off the board voids the visit, scores 0 |
| Gotcha V2 | target 301, 101, 501; finish any dart, double; kill back to 0, skip a turn |
| Gold Hunt V2 | rounds 5 to 20 (10); equal gold: draw, extra round |
| Blackjack Darts V2 | rounds 1 to 10 (1), a different seat first each round, most rounds won |
| Indy 500 V2 | race 500 with a stop every 100, or 250 with a stop every 50; pit stop: either bull or one double |

Two readings of rules the sources leave open: a keypad total that lands on a Gotcha target counts as finished on a double, since it carries no darts; and two skips earned before a turn comes round cost two turns.
