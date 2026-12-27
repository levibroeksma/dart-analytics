<!--
status: canonical
scope: architecture/trivia
read-when: checkout quiz, trivia tools, standalone practice features
updated: 2026-12-27
-->

# Checkout Trivia Architecture

> **Version:** 1.0.0 (2026-12-27 — built, as multiple choice instead of keypad entry; prior 0.1.0 2026-08-28, initial architecture) [pending:checkout-trivia-multiple-choice]
>
> A standalone, untimed flashcard quiz for drilling checkout routes: what it covers, what it deliberately excludes, and the one existing game module it reuses.
>
> Checkout chart it reuses: `app/src/modules/game/checkout-path.module.ts`. Explicitly not integrated with: `01-Routines.md`.

---

# Purpose

Checkout Trivia is a standalone flashcard quiz: shown a number, the player picks the checkout route they would throw from four answers. It exists to build the route recall a player needs mid-leg, drilled outside a live game rather than during one.

`docs/game-rules/training/trivia/README.md` frames "trivia" as a family of standalone practice tools, explicitly outside the `game_types` model. This document is the first tool in that family, and the first to resolve what "standalone" means in practice.

---

# Scope and Status

Built on 2026-12-27.

In scope: the question pool and its filters, how the four answers are made, the answer-evaluation model, the "If you miss" lines, and where the code lives.

Out of scope, deliberately — see §Explicitly Deferred for the reasoning behind each: time pressure or decision-speed training, persisted attempt history, and any integration with `01-Routines.md`.

---

# Architectural Placement

Checkout Trivia is fully standalone: its own route, its own state, no dependency on `01-Routines.md` and no code shared with it.

`01-Routines.md` reserves a `CHECKOUT` Exercise Type and supports exercises that need no game engine, so folding this quiz into that framework was considered and rejected — not because it is a poor conceptual fit, but because concrete mismatches make it a poor V1 fit: every exercise there is duration-bound while this quiz's natural unit is question count, and `09`'s only non-dart-input precedent (Warm-Up) evaluates nothing, while this quiz evaluates a picked answer, not a dart.

If a `CHECKOUT` Exercise Type becomes real, integrating this quiz into it is a fresh decision made against the code that exists then. Nothing here is shaped to anticipate it.

---

# Question Pool and Configuration

The pool is every target 41–170 — 130 numbers. Single-dart checkouts and everything below 41 are excluded entirely, not filtered out: every number 2–40 finishes in at most two darts, and the twenty even numbers in that range finish in one, which makes the whole range too obvious to drill.

| Bucket | Count |
| ------ | ----- |
| Two-dart finishes | 59 |
| Three-dart finishes | 64 |
| Bogeys (no finish exists) | 7 — 159, 162, 163, 165, 166, 168, 169 |

Configuration:

```ts
export type CheckoutTriviaFinish = "ALL" | "TWO" | "THREE";

export type CheckoutTriviaFilter = {
  finish: CheckoutTriviaFinish;
  rangeMin: number; // clamped to 41
  rangeMax: number; // clamped to 170
};
```

Filters compose. `finish` defaults to `ALL`; narrowing to one bucket excludes bogeys by construction, since a bogey has no dart count to match. Range (e.g. 89–125) clamps to [41, 170] and keeps bogeys inside it — recognizing "this one has no checkout" within a drilled range is realistic, and is exactly what a dart-count filter alone would hide. Question count runs 10 up to whatever the two filters above leave, default 25, drawn as a random subset without replacement; if fewer than 10 targets remain, it clamps down to that smaller size rather than blocking configuration.

---

# Answers

`buildQuestion(target)` gives each target four answers, shuffled. A route is written in the chart's own labels (`"T20 D7"`), so an answer is a plain string.

| Answer | Rule |
| ------ | ---- |
| Preferred route | `checkoutPathFor(target)`, always present unless the target is a bogey |
| Alternate finish | One other finish with as many darts, when there is one; other darts, not the same ones reordered. A three-dart alternate opens on T20, T19, T18 or T17 |
| Not possible | Always present from 159 (the lowest bogey) up, so its presence gives nothing away |
| Wrong routes | A right answer with one dart up to three numbers off, taken from each right answer in turn; so the answer most like the others is not always the preferred one |

A bogey offers "Not possible" and the chart routes of numbers up to six away.

---

# Evaluation Model

No general checkout-route solver is needed: rating an answer is arithmetic on the picked route.

```ts
export type CheckoutAnswerTier =
  "PREFERRED" | "ALTERNATE" | "INCORRECT" | "NO_FINISH";

export function isValidFinish(target: number, darts: readonly string[]): boolean;

export function classifyCheckoutAnswer(target: number, answer: string): CheckoutAnswerTier;
```

An exact match to the chart, dart order included, is `PREFERRED`; another route that sums to the target and ends on a double or the inner bull is `ALTERNATE`; everything else is `INCORRECT`. "Not possible" is `NO_FINISH` (right) on a bogey and `INCORRECT` elsewhere.

---

# If You Miss

`checkoutPathFor` returns the route, never why it is preferred. `missNotes(target, route)` calculates the part of the reason that can be calculated: what is left when the opening treble lands in its single, with the finish for the two remaining darts (`checkoutPathWithin`), and what is left when the last double lands in its single. An incorrect answer shows the preferred route's lines, an alternate shows both routes' lines. No text is written per target.

---

# Interface Flow

The page has three phases: `configure` (settings), `play` (the number and a 2×2 grid of answers) and `results`. A tap on an answer brings the next question without feedback. The last answer waits in `lastAnswer` behind a confirmation, where it can still be changed.

The results sheet lists every question with the answer in its tier's colour: teal for `PREFERRED` and `NO_FINISH`, amber for `ALTERNATE`, red for `INCORRECT`. The last two show the preferred route under the answer and an info button that opens the "If you miss" lines; a bogey shows "No finish exists" and no button.

---

# Code Placement and Reuse

Routes:

```
app/src/pages/training/checkout-trivia/index.astro  # the quiz itself — flat card, sibling of quick-subtract (D265)
```

Sibling to `games/`, never under it — this is not a `game_types` game. No `pages/api/**` route and no `api/sessions/*` call: there is nothing to create or persist server-side.

The set is a class, so it lives under `modules/` per the OOP boundary, like Quick Subtract's; the plain functions stay in `lib/training/trivia/`.

```
app/src/modules/training/trivia/
└── checkout-trivia-set.module.ts      # CheckoutTriviaSet — the open question, results[], the last-answer gate
app/src/lib/training/trivia/
├── checkout-trivia-play.data.ts       # Alpine.data factory — phase, settings, the set
├── checkout-trivia-pool.ts            # buildCheckoutTriviaPool, clamps, drawQuestions
├── checkout-trivia-options.ts         # buildQuestion
├── checkout-trivia-evaluation.ts      # isValidFinish, classifyCheckoutAnswer
├── checkout-trivia-miss.ts            # missNotes
└── types.ts
```

`checkout-trivia-play.data.ts` is a `.data.ts` Alpine factory, which forbids `$persist` by the existing suffix convention — ephemeral by construction.

The only imports from existing game code are `checkoutPathFor` and `checkoutPathWithin` from `@modules/game/checkout-path.module`. No `GameEngine`, no ruleset, no seat or participant concept, no `api/sessions/*`, is touched anywhere in this design.

---

# Testing Strategy

| File | Asserts |
| ---- | ------- |
| `checkout-trivia-evaluation.test.ts` | `isValidFinish`/`classifyCheckoutAnswer` against the real chart, bogeys and both bulls included. |
| `checkout-trivia-pool.test.ts` | Pool composition asserted against `checkoutPathFor` at test time — 59/64/7 — never a hardcoded list. Range clamping, filters excluding bogeys, question-count bounds, no target drawn twice. |
| `checkout-trivia-options.test.ts` | Every target gets four different answers with the right one among them; "Not possible" from 159 up. |
| `checkout-trivia-miss.test.ts` | What each miss leaves. |
| `checkout-trivia-set.module.test.ts` | Advancing, the last-answer gate, one result per question, counts. |
| `checkout-trivia-play.data.test.ts` | Phase transitions and settings settling into their bounds. |

---

# Explicitly Deferred

Decided against for V1, recorded so none of it is re-litigated as an oversight.

- **Time pressure or decision-speed training.** V1 is untimed throughout — no timer field anywhere in the data shapes above. A speed layer, if ever built, is a separate design on top of this one, not a retrofit.
- **Persisted attempt history.** No schema, no API call, nothing server-side. `results[]` in `CheckoutTriviaSet` is already a list of discrete per-question outcomes rather than a running tally, so a future persistence layer folds that list rather than requiring anything here to be re-derived.
- **Integration with `01-Routines.md`.** No shared contract, no shared code, no seam kept open. See §Architectural Placement.
- **Handwritten explanations per target.** Replaced by the calculated lines in §If You Miss.

---

# Related Documents

| Document | Relationship |
| -------- | ------------ |
| `docs/game-rules/training/trivia/README.md` | The category framing this document resolves the "target shape" question for. |
| `docs/game-rules/training/trivia/checkouts.md` | The rules this document implements. |
| `app/src/modules/game/checkout-path.module.ts` | The chart this design reuses in full. |
| `../08-DartBot.md` | Neighboring document, one level up in `docs/architecture/`. Its Module Boundary section describes a proposed extension to the frontend module/folder docs, not current convention — not mirrored here for that reason. |
| `01-Routines.md` | The framework this document deliberately does not integrate with — see §Architectural Placement. |
