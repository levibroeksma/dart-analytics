---
id: pending
status: accepted
date: 2026-12-27
origin: contemporaneous
original-date:
tags: [training, trivia, checkout-trivia]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Checkout Trivia is multiple choice with calculated explanations

## Context and Problem Statement
`09-Training/02-Trivia.md` planned Checkout Trivia as an unbuilt quiz where the player enters a route on a dart keypad, with about 123 handwritten explanations to follow. The owner rejected the keypad when it was drawn and asked for four answers in a 2×2 grid.

## Decision Drivers
* One tap per question.
* The four answers must not give away which one is right.
* An explanation for every route, without writing one per target.

## Considered Options
* Four answers in a 2×2 grid, generated from the checkout chart
* Route entry on a dart keypad
* Hand-authored answers and explanations per target

## Decision Outcome
Chosen option: "Four answers in a 2×2 grid, generated from the checkout chart", because it is what the owner asked for and it covers all 130 targets without authored content.

### Consequences
* Good, because "Not possible" is offered at every target from 159 up and wrong routes resemble both right answers, so neither gives the answer away.
* Good, because the "If you miss" lines are calculated for every route.
* Bad, because recognising a route is easier than recalling it.
* Neutral, because the set is a class in `modules/training/trivia/`, where D0261 expected plain functions only.

### Confidence
High: the owner approved the drawn design.

### Revisit When
The quiz gets persistence, or a mode that asks the player to recall the route without answers to choose from.

### Confirmation
`app/tests/lib/training/trivia/checkout-trivia-options.test.ts` checks the four answers of every target.

## Pros and Cons of the Options
### Four answers in a 2×2 grid, generated from the checkout chart
* Good, because it is fast and needs no authored content.
* Bad, because one in four answers is right by chance, more where an alternate is offered.

### Route entry on a dart keypad
* Good, because it tests recall.
* Bad, because it takes up to six taps per question; the owner rejected it.

### Hand-authored answers and explanations per target
* Good, because an explanation can cover more than what a miss leaves.
* Bad, because it is about 123 texts to write and keep in step with the chart.

## Evidence / More Information
Decided: 2026-12-27

* Owner answers in the project thread, 2026-12-27.
* Builds on D0261: no `game_types` row, no persistence, outside the `GameEngine` contract.
