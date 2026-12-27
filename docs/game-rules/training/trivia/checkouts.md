# Checkout trivia

Current version: V1 (shipped 2026-12-27)

## Features

Version vocabulary: see `../../templates/GAME_RULESET_TEMPLATE.md`.

| Feature | Version | Reason |
| --- | --- | --- |
| Target pool 41–170 | V1 | |
| Targets 2–40 in the pool | Dropped | Every number below 41 finishes in at most two darts and the twenty even ones finish in one, which makes the range too obvious to drill (`09-Training/02-Trivia.md` §Question Pool and Configuration) |
| Filter by two-dart or three-dart finish | V1 | |
| Filter by custom range (clamped to 41–170) | V1 | |
| Question count 10 to pool size, default 25 | V1 | |
| Multiple choice: four answers in a 2×2 grid | V1 | |
| Not possible: an answer declaring a Bogey target unfinishable, offered from 159 up | V1 | |
| Keypad entry of a route, dart by dart | Dropped | Owner, 2026-12-27: the quiz is multiple choice |
| Back undoes one entered dart per tap | Dropped | Belonged to keypad entry; one tap is a whole answer, and only the last one can still be changed |
| Completion gate on the last question | V1 | |
| Summary tiers: Preferred, Valid alternate, Incorrect, Correctly declared impossible | V1 | |
| If you miss: what each route leaves on a miss, behind an info button | V1 | |
| Handwritten explanation per target | Dropped | The If you miss lines are calculated for every route, so no text per target is needed |
| Time pressure / decision-speed training | Dropped | V1 is untimed throughout and carries no timer field anywhere; a speed layer would be a separate design on top of this one, not a retrofit |
| Persisted attempt history | Deferred | Blocker: a trivia tool sits outside the `game_types` model entirely, so there is no schema, session or API route to persist a set against — see Persistence |
| Integration with training routines | Deferred | Blocker: `09-Training/01-Routines.md`'s `CHECKOUT` exercise type does not exist; its exercises are duration-bound while a set's natural unit is question count, and its only non-dart-input precedent evaluates nothing |

## Identity

Knowing which route to throw is a large part of darts — in 501 and in the
checkout games, Ten Up One Down and 121. What matters is knowing which order
survives a miss: a route that leaves you another dart, at the bull or at a
better setup, rather than one that strands you.

This is a flashcard drill for exactly that recall, off the board. It
deliberately excludes the board itself: nothing is thrown, nothing is timed, and
nothing is kept between sessions.

## Objective

A correct answer is the offered route that finishes the shown target exactly,
with the last dart a double or the inner bull — or, on a Bogey, the declaration
that no route exists.

The player is working on **accuracy of recall**, not speed. V1 is untimed
throughout.

## Question model

- Questions are drawn from the targets **41–170**, 130 numbers in all: 59 that
  finish in two darts, 64 in three, and 7 Bogeys — 159, 162, 163, 165, 166, 168
  and 169 — that cannot be finished at all.
- One question is one target number, shown on its own.
- A target usually admits several valid routes. One of them is the **Preferred**
  route; the rest are **Valid alternate**. A Bogey admits none.

## Answer & feedback

The player answers by tapping one of four answers in a 2×2 grid.

```
-- target --

    121

-- answers --

| T20 T11 D14 | T17 T20 D5  |
| T20 T12 D14 | T17 T18 D5  |
```

- The **Preferred** route is always one of the four, and so is one
  **Valid alternate** with the same number of darts when the target has one.
- The other answers are wrong routes: a right answer with one dart up to three
  numbers off. They are taken from both right answers in turn, so the answer
  that looks most like the others is not always the Preferred one.
- **Not possible** is offered at every target from 159 up, so its presence does
  not give a Bogey away. On a Bogey the other three are the routes of numbers up
  to six away.
- The four stand in random order.

**No feedback during the set.** One tap answers the question and the next target
appears with nothing said about the answer. Everything is shown at the end.

## Set structure

- One set is the configured question count: **10** up to whatever the filters
  leave, default **25**.
- Targets are drawn as a random subset without replacement.
- The dart-count and range filters compose. Narrowing to two-dart or three-dart
  finishes excludes Bogeys by construction, since a Bogey has no dart count to
  match; a range keeps any Bogeys inside it, because recognising an unfinishable
  number within a drilled range is the realistic case.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Questions | Default **25** (min **10**, max the filtered pool size) | Editable |
| Dart count | Both two- and three-dart finishes | Editable |
| Range | 41–170, clamped to those bounds | Editable |

If the filters leave fewer than 10 targets, the question count clamps down to
that smaller size rather than blocking configuration.

## Ends when

The last question of the set is answered. A confirmation modal stands in front
of the results, where the last answer can still be changed. There is no clock
and no way to fail out early.

## Result

The number of correct answers, a count per tier, and every question: the target,
the answer given and its tier.

- **Preferred** and **Correctly declared impossible** — teal, no info button;
  both count under Preferred.
- **Valid alternate** — amber, with the Preferred route under it. Counts as
  correct.
- **Incorrect** — red, with the Preferred route under it, or "No finish exists"
  on a Bogey.

The info button opens **If you miss**: what is left when the route's first
treble, and then its double, lands in the single next to it. A Valid alternate
shows these lines for both routes. A Bogey has no info button.

```
18 of 25 correct

Preferred 14 · Alternate 4 · Incorrect 7
-----------------------
41    9 D16                       (teal)
-----------------------
121   T17 T20 D5                  (amber)      (i)
      Preferred T20 T11 D14
      If you miss
      Preferred: Single 20 leaves 101, ...
      Yours: Single 17 leaves 104, ...
-----------------------
134   T20 T15 D16                 (red)        (i)
      Preferred T20 T14 D16
-----------------------
```

## Persistence

**Nothing survives the session.** No `game_types` row, no runtime rows, no
history — the Quick Subtract precedent (D261), which this tool follows rather
than re-decides. The set's per-question outcomes live only in the page's own
state while it is open.

## Later versions

### Other

- Persisted attempt history, once a tool outside the `game_types` model has
  somewhere to persist to.
- A place inside the training routines, if a `CHECKOUT` exercise type ever
  becomes real — a fresh decision against the code that exists then, not a seam
  kept open now.

## Glossary

| Term | Version | Meaning |
| --- | --- | --- |
| **Bogey** | V1 | A target that no dart sequence can finish: 159, 162, 163, 165, 166, 168, 169. |
| **Preferred** | V1 | The answer matches the route the checkout chart gives for that target. |
| **Valid alternate** | V1 | The answer finishes the target exactly on a double or the inner bull, but by a different route. |
| **Incorrect** | V1 | A route that does not finish the target, or "not possible" on a target that has a finish. |
| **Correctly declared impossible** | V1 | "Not possible" answered on a Bogey. |

## Open questions

None.
