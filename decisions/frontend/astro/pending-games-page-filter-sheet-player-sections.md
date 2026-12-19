---
id: pending
status: accepted
date: 2026-12-19
origin: contemporaneous
original-date:
tags: [frontend, games-page, filter, catalog, seats]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Games page: players from seat limits, two player sections, filter sheet

## Context and Problem Statement
The games page did not say which games need two or more players. Each card showed the catalog Format tags (Solo, 1v1, Multiplayer, Teams), which come from the rulebooks rather than from what the app seats: 18 of 41 cards disagreed with the session seat limits (Mickey Mouse and Bull 500 seat one player, Ace and Shoot Out need two, no game seats teams). The list was three groups, with Match play mixing solo-only, versus and 3–4-player games. The owner asked for a filter and a re-order, and picked the filter sheet (option C) from four drawn alternatives in the Screens artifact ("Games page filters").

## Decision Drivers
* A card must state the seats its setup really offers.
* Who is at the board is the first question when picking a game.
* The page must stay one scroll of grouped rows by default.

## Considered Options
* A. Chip row (All, Solo or versus, 2+ players, 3–4 players, DartBot)
* B. "Who's playing" segmented control (Any, 1–4)
* C. Filter sheet (Players, Opponent, Difficulty, Skill, Order) with applied chips
* D. Two tabs (Solo or versus, 2+ players)

## Decision Outcome
Chosen option: "C. Filter sheet", the owner's pick. Shared by every option and built with it: one Players pill per card derived from `SEAT_FLOORS`/`SEAT_CAPS` (moved to `lib/game/rulesets/seat-limits.ts`) over the card's own ruleset plus its game type's unclaimed versions, a DartBot pill from `RULESET_DARTBOT`, the Format tags dropped from game cards, and the list in two sections by seat floor (Solo or versus: Match, Practice, Classics; 2+ players: Score races, Last one standing, Claim the board, Sports night).

### Consequences
* Good, because the pill can never disagree with what setup allows; a test pins every card's range.
* Good, because the sheet holds every facet without crowding the page header.
* Bad, because the filter is one tap further away than a chip row, and A–Z/Easiest orders render a second, flat copy of the rows.
* Neutral, because the catalog Format tags stay in the database and still describe the rulebooks.

### Confidence
Medium — the sheet's reach and the flat sorted list are untested with real use.

### Revisit When
A game's seat limits gain teams or 2v2, or the owner asks for the filter to persist between visits.

### Confirmation
`tests/lib/game/rulesets/games-visibility.test.ts` (seat range per card, section per seat floor), `tests/lib/game/games-filter.test.ts`, `tests/lib/game/games-index.data.test.ts`.

## Pros and Cons of the Options
### A. Chip row
* Good, because one tap.
* Bad, because only one facet at a time.

### B. Who's playing
* Good, because it answers the board-side question directly.
* Bad, because opponent, difficulty and skill have no place.

### D. Two tabs
* Good, because the split cannot be missed.
* Bad, because the two lists are never seen together.

## Evidence / More Information
Decided: 2026-12-19 (owner, project thread "Design games page filters and order"). Designs: Screens artifact, Game Screens.html § "Games page: filters and order".
