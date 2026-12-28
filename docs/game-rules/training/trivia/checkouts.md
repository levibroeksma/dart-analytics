# Checkout trivia

Current version: V2 (shipped 2026-12-28)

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
| Show the answer: Right away (default) or At the end | V2 | The route is shown while the question is still in mind |
| Speed round: as many as possible in 1, 2 or 3 minutes | V2 | A route has to come instantly during a match |
| Weak spots: a daily review that brings checkouts back at growing gaps | V2 | Asks most often what is not known yet |
| Map of all 130 checkouts: Known, Learning, Weak and New | V2 | Shows what is left to learn |
| Every answer saved to the account | V2 | The review needs them, on every device |
| Integration with training routines | Deferred | Blocker: `09-Training/01-Routines.md`'s `CHECKOUT` exercise type does not exist; its exercises are duration-bound while a set's natural unit is question count, and its only non-dart-input precedent evaluates nothing |

## Identity

Knowing which route to throw is a large part of darts — in 501 and in the
checkout games, Ten Up One Down and 121. What matters is knowing which order
survives a miss: a route that leaves you another dart, at the bull or at a
better setup, rather than one that strands you.

This is a flashcard drill for exactly that recall, off the board. It
deliberately excludes the board itself: nothing is thrown. The goal is that the
route comes instantly during a match, without breaking concentration or rhythm.

## Objective

A correct answer is the offered route that finishes the shown target exactly,
with the last dart a double or the inner bull — or, on a Bogey, the declaration
that no route exists.

There are three ways to practise, chosen above the settings:

- **Quiz**: accuracy of recall, untimed.
- **Speed round**: speed, against a clock.
- **Weak spots**: keeping every route known, by asking the ones that are due.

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

**Right away.** Once an answer is tapped, the Preferred answer turns blue and the
others dim.

- The Preferred answer: "Right", and the next target follows by itself after
  0.4 seconds.
- A wrong one turns red, with what it adds up to and what the Preferred route
  leaves on a miss. The player taps the blue answer to go on.
- A Valid alternate turns amber, "Also finishes, but is not preferred". It counts
  as correct; the player still taps the blue answer to go on.

In a speed round the Preferred route of a wrong or alternate answer shows for
1.5 seconds, then the next target follows by itself. The clock keeps running.

**At the end** (Quiz only). One tap answers the question and the next target
appears with nothing said about the answer.

## Set structure

- One set is the configured question count: **10** up to whatever the filters
  leave, default **25**.
- Targets are drawn as a random subset without replacement.
- The dart-count and range filters compose. Narrowing to two-dart or three-dart
  finishes excludes Bogeys by construction, since a Bogey has no dart count to
  match; a range keeps any Bogeys inside it, because recognising an unfinishable
  number within a drilled range is the realistic case.

**Speed round.** Targets come from the filtered pool in random order, without a
fixed number; a pool that runs out starts over. A pause stops the clock and hides
the target and its answers.

**Weak spots.** A review asks, in this order: the checkouts missed last time, the
ones that are due again, and new ones, at most ten a day, lowest first. A missed
checkout is asked again later in the same review, until it is right.

| Answer | Asked again |
| --- | --- |
| Wrong | The next day |
| Preferred, within 3 seconds | After 3 days, then 7, 14 and 30, one step further each time |
| Preferred but slower, or a Valid alternate | After the same gap as before; the next day for a new one |
| Not wrong, before the day it is due | No change |

- Answers from the quiz and the speed round count too.
- With nothing due, the review offers the Weak ones, or else the ten checkouts
  with the shortest gap.
- The map shows every checkout as Known, Learning, Weak or New. Tapping one shows
  its route and when it comes back.

## Config & presets

| Setting | Preset | On config screen |
| --- | --- | --- |
| Show the answer (Quiz) | Right away | Editable |
| Time (Speed) | 1 minute (1, 2 or 3) | Editable |
| Questions (Quiz) | Default **25** (min **10**, max the filtered pool size) | Editable |
| Dart count (Quiz, Speed) | Both two- and three-dart finishes | Editable |
| Range (Quiz, Speed) | 41–170, clamped to those bounds | Editable |

If the filters leave fewer than 10 targets, the question count clamps down to
that smaller size rather than blocking configuration.

## Ends when

- **Quiz**: the last question is answered. With the answers at the end, a
  confirmation stands in front of the results, where the last answer can still be
  changed.
- **Speed round**: the time is up. The open question is dropped.
- **Weak spots**: every question is answered and every missed one has been right
  once.

## Result

The score, a bar with its parts, three facts, and every question: the target, the
answer given and its tier.

| | Score | Facts | List |
| --- | --- | --- | --- |
| Quiz | correct answers of the set | Preferred, Alternate, Incorrect | in the order asked, with If you miss |
| Speed round | correct answers in the time | Missed, Within 3 s, Average time | missed first, then the slowest, with the time; amber over 3 seconds |
| Weak spots | right at the first ask, of the review | Known, Learning, Weak, each with its change | missed first, then what comes back soonest, with the day |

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
Quiz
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

**Every answer is saved to the account**, in all three ways: the target, the
answer, the time it took and the moment. Leaving a set early keeps the answers
given so far. An answer given without a connection waits on the device and is
sent the next time Checkout Trivia opens or a set ends.

What an answer means (its tier, when a checkout comes back) is worked out when it
is read, never saved. There is still no `game_types` row and no session [pending:checkout-answers-stored-as-facts].

## Later versions

### Other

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
| **Known** | V2 | Right last time, with a gap of 14 days or more. |
| **Learning** | V2 | Right last time, with a gap under 14 days. |
| **Weak** | V2 | Wrong last time. |
| **New** | V2 | Never asked. |

## Open questions

None.
