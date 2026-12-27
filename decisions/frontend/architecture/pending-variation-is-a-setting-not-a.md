---
id: pending
status: accepted
date: 2026-12-27
origin: contemporaneous
original-date:
tags: [games-page, card, around-the-clock, nine-lives]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# A variation is a setting, not a card: Nine Lives leaves the Games page

## Context and Problem Statement
The Games page had a Nine Lives card that opened the Around the Clock setup with its Nine Lives switch on (D0481, D0482). The owner read it as a defect: the card names one game and opens another.

## Decision Drivers
* A card opens the game it names.
* Nine Lives is a variation of Around the Clock, whose setup already offers it.

## Considered Options
* Remove the card and keep the switch on the Around the Clock setup.
* Keep the card.

## Decision Outcome
Chosen option: "Remove the card and keep the switch on the Around the Clock setup", because the variation stays playable and the page lists each game once.

### Consequences
* Good, because every game type has one card.
* Bad, because Nine Lives is one step further away and no longer found by name on the Games page.
* Neutral, because `AROUND_THE_CLOCK_V3`, its rules file, its tags and `ruleset_version_tags` stay: played sessions and open ones still need the ruleset, and an open one resumes through the Around the Clock card.

### Confidence
High: the owner asked for it.

### Revisit When
A variation needs a setup the parent game's page cannot hold.

### Confirmation
`app/tests/lib/game/rulesets/games-visibility.test.ts` holds Around the Clock to one card.

## Pros and Cons of the Options
### Remove the card and keep the switch on the Around the Clock setup
* Good, because the card and the page it opens always match.
* Bad, because the variation is less visible.

### Keep the card
* Good, because Nine Lives is one tap away.
* Bad, because it opens a page titled Around the Clock.

## Evidence / More Information
Decided: 2026-12-27

* Owner request in the project thread, 2026-12-27.
* Builds on D0481 and D0482, which stay in force for the ruleset and the tag table.
