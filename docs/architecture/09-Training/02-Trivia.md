<!--
status: canonical
scope: architecture/trivia
read-when: checkout quiz, trivia tools, standalone practice features
updated: 2026-12-28
-->

# Checkout Trivia Architecture

> **Version:** 2.0.0 (2026-12-28 — answers right away, speed round, weak spots review and saved answers [pending:checkout-answers-stored-as-facts]; prior 1.0.0 2026-12-27, built as multiple choice instead of keypad entry D0689)
>
> A standalone flashcard trainer for drilling checkout routes: what it covers, what it deliberately excludes, and the one existing game module it reuses.
>
> Checkout chart it reuses: `app/src/modules/game/checkout-path.module.ts`. Explicitly not integrated with: `01-Routines.md`.

---

# Purpose

Checkout Trivia is a standalone flashcard quiz: shown a number, the player picks the checkout route they would throw from four answers. It exists to build the route recall a player needs mid-leg, drilled outside a live game rather than during one.

`docs/game-rules/training/trivia/README.md` frames "trivia" as a family of standalone practice tools, explicitly outside the `game_types` model. This document is the first tool in that family, and the first to resolve what "standalone" means in practice.

---

# Scope and Status

Built on 2026-12-27; the speed round, the weak spots review and saved answers on 2026-12-28.

In scope: the question pool and its filters, how the four answers are made, the answer-evaluation model, the "If you miss" lines, the three ways to practise, how answers are saved and folded into a review, and where the code lives.

Out of scope, deliberately — see §Explicitly Deferred for the reasoning: any integration with `01-Routines.md`.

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

The page has three phases: `configure` (a switch between Quiz, Speed and Weak spots, with the settings or the checkout map under it), `play` (the number, the feedback under it and a 2×2 grid of answers) and `results`.

| Way | `rule` of the set | Moves on | Ends |
| --- | ----------------- | -------- | ---- |
| Quiz, answers right away | `atOnce` | By itself after a right answer (0.4 s), else on a tap on the right key | After the last question |
| Quiz, answers at the end | none | On every answer; the last one waits in `lastAnswer` behind a confirmation | On "See results" |
| Speed | `atOnce` | By itself (0.4 s right, 1.5 s otherwise) | On the clock; `CheckoutRun` keeps adding questions |
| Weak spots | `atOnce`, `repeatMissed` | As the quiz | When every missed question was right once |

`checkoutSheet` turns the results into one shape for the results sheet: score, bar, three facts, rows. An answer's tier colours it: teal for `PREFERRED` and `NO_FINISH`, amber for `ALTERNATE`, red for `INCORRECT`.

---

# Saved Answers and the Review

Every answer is a fact in `checkout_answers` (`05-Database/06-Spec/03-Player-Layer.md`): target, answer, answering time, moment. Tier, gap and next day are derived [pending:checkout-answers-stored-as-facts].

`foldAnswers` folds answers in order into `CheckoutProgress` per target (`gap`, `due`, `missed`, `first`). The service runs it over the last 400 days in the caller's time zone; the page runs the same function on every new answer, so the map and the results are right without a second read. The longest gap is 30 days, so a checkout still in practice has climbed back to its gap well inside that window.

`$store.checkoutAnswers` holds the answers not yet sent in `$persist`. They are sent when the page opens, before the review is read, and when a set ends. A failed send leaves them for the next time; a batch the server refuses as invalid is dropped, because sending it again cannot work.

---

# Code Placement and Reuse

Routes:

```
app/src/pages/training/checkout-trivia/index.astro  # the quiz itself — flat card, sibling of quick-subtract (D265)
```

Sibling to `games/`, never under it — this is not a `game_types` game. It has its own two routes, `POST /api/checkout-answers` and `GET /api/checkout-answers/review`, and makes no `api/sessions/*` call.

The set and the run are classes, so they live under `modules/` per the OOP boundary, like Quick Subtract's; the plain functions stay in `lib/training/trivia/`.

```
app/src/modules/training/trivia/
├── checkout-run.module.ts             # CheckoutRun — a set being played: answering time, pace, clock, pause
└── checkout-trivia-set.module.ts      # CheckoutTriviaSet — the open question, results[], repeats, the last-answer gate
app/src/lib/training/trivia/
├── checkout-trivia-play.data.ts       # Alpine.data factory — phase, settings, the run, the sheet
├── checkout-map.data.ts               # Alpine.data factory — the weak spots overview
├── checkout-trivia-start.ts           # quizRun, reviewRun: the questions and rule per way
├── checkout-progress.ts               # foldAnswers, stateOf — shared with the service
├── checkout-review.ts                 # the review queue, the due card, the map's texts
├── checkout-verdict.ts                # the feedback on an answer and the state of each key
├── checkout-results.ts                # checkoutSheet
├── checkout-trivia-pool.ts            # buildCheckoutTriviaPool, clamps, drawQuestions
├── checkout-trivia-options.ts         # buildQuestion
├── checkout-trivia-evaluation.ts      # isValidFinish, classifyCheckoutAnswer
├── checkout-trivia-miss.ts            # missNotes
└── types.ts
app/src/stores/checkout-answers.store.ts          # unsent answers ($persist), progress, load/add/flush
app/src/services/checkout-answer.service.ts       # saves a batch, derives the review
app/src/repositories/checkout-answer.repository.ts
```

A set in progress is not kept: `checkout-trivia-play.data.ts` is a `.data.ts` Alpine factory, which forbids `$persist` by the existing suffix convention.

The only imports from existing game code are `checkoutPathFor` and `checkoutPathWithin` from `@modules/game/checkout-path.module`. No `GameEngine`, no ruleset, no seat or participant concept, no `api/sessions/*`, is touched anywhere in this design.

---

# Testing Strategy

| File | Asserts |
| ---- | ------- |
| `checkout-trivia-evaluation.test.ts` | `isValidFinish`/`classifyCheckoutAnswer` against the real chart, bogeys and both bulls included. |
| `checkout-trivia-pool.test.ts` | Pool composition asserted against `checkoutPathFor` at test time — 59/64/7 — never a hardcoded list. Range clamping, filters excluding bogeys, question-count bounds, no target drawn twice. |
| `checkout-trivia-options.test.ts` | Every target gets four different answers with the right one among them; "Not possible" from 159 up. |
| `checkout-trivia-miss.test.ts` | What each miss leaves. |
| `checkout-trivia-set.module.test.ts` | Advancing, the last-answer gate, one result per question, repeats. |
| `checkout-run.module.test.ts` | Answering time, the pace of the feedback, clock and stop. |
| `checkout-progress.test.ts` | Every review rule, days per time zone, the four states. |
| `checkout-review.test.ts` | The queue, the due card and the map's notes. |
| `checkout-results.test.ts`, `checkout-verdict.test.ts` | The sheet per way to practise; the feedback texts. |
| `checkout-answers.store.test.ts` | Batches, a failed send, a refused batch. |
| `checkout-trivia-play.data.test.ts` | Phase transitions and settings settling into their bounds. |

---

# Explicitly Deferred

Decided against, recorded so none of it is re-litigated as an oversight.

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
