<!--
status: canonical
scope: architecture/statistics/sections
read-when: adding, changing, or choosing insight sections for a statistics game page
updated: 2026-12-26
-->

# Statistics — Section Catalog

> **Version:** 1.24.0 (2026-12-26, §4.2 switching [pending:switching-split-by-aim]; prior 1.23.0 2026-12-25, §4 skill sections: doubles D0668; prior 1.22.0 2026-12-24, `marks` counts every run of a timed session, D0664; prior 1.21.0 2026-12-24, `training-result` reads the best run of `SINGLES_V5`, D0654; prior 1.20.0 2026-12-24, `training-result` groups `SINGLES_V4` by `target_set`, D0651; prior 1.19.0 2026-12-24, D0648: 501 standard-rules filter; prior 1.18.0 2026-11-26, D0572: Baseball on the Track games page; prior 1.17.0 2026-11-26, D0571: Fives page; prior 1.16.0 2026-11-25, D0569: Elimination page; prior 1.15.0 2026-11-20, D0566: Marks page; prior 1.14.0 2026-11-19, D0565: Checkout page; prior 1.13.0 2026-11-17, D563: Ace page; prior 1.12.0 D562: Track games page; prior 1.11.0 D561: Doubles Training page; prior 1.10.0 D560: near-miss distance rule; prior 1.9.0 2026-11-15, D558: 501 page layout; prior 1.8.0 2026-11-13, D556; prior 1.7.0 2026-11-12, D555; prior 1.6.12 2026-10-05, D414; prior 1.6.11 2026-10-04, D413; prior 1.6.10 2026-10-04, D412; prior 1.6.9 2026-10-04, D411; prior 1.6.8 2026-10-04, D410; prior 1.6.7 2026-10-04, D408; prior 1.6.6 2026-10-04, D407; prior 1.6.5 2026-10-04, D406; prior 1.6.4 2026-10-03, D402; prior 1.6.3 2026-10-03, D401; prior 1.6.2 2026-10-03, D399; prior 1.6.1 2026-10-03, D397; prior 1.6.0 2026-10-03, D396)
>
> The shared insight-section library and the section list of each game page.
> Registry fields, tags, compute sites and the query contract are defined once in
> `00-Overview.md`; this file only applies them. Status: `session-result`,
> `completion`, `volume`, `heatmap`, `target-accuracy`, `confusion`,
> `grouping`, `miss-direction`, `loose-darts`, `checkout-rate`,
> `double-performance`, `checkout-path`, `bust-rate`, `leg-stats`,
> `ladder-progress`, `scoring-trend`, `treble-rate`, `shanghai-count`,
> `atc-darts-per-target`, `bobs27-survival` and `training-result` are **built**
> (phase 1 + 2 + 3 + 4, #738), and so are the five 501 inferred-aim sections
> (`large-target-accuracy`, `aim-drift`, `double-accuracy`,
> `double-preference`, `setup-success`, D555); every other section below is still designed, not built. Phase 4
> (D370) also widens `target-accuracy`, `confusion`, `miss-direction` and
> `loose-darts` onto the `intent-derived` family (Singles Training, Shanghai,
> Around the Clock) — those four were already built in phase 2 for
> `intent-stored`. Phase 6 (D372) adds the Routines tab's four sections
> (§3), all built.

---

# 1. Shared Section Library

Sections are reusable across games; a page picks them by capability tag
(`00-Overview.md` §3). "Site" follows `00-Overview.md` §4.

| Section | Requires | Site | Reason for site | Bucketable | Insight |
| ------- | -------- | ---- | --------------- | ---------- | ------- |
| `heatmap` | `board` | sql | grid binning of coordinates collapses months of darts to a fixed grid | no | where darts land in the range; filter by target where intent exists; on Singles, Shanghai and Around the Clock a filtered request folds server-side (D408); on 501 the filter is an inferred aim key, `WIRE:a-b` included, and folds server-side over the darts resolved to it (D555) |
| `grouping` | `board` + `intent-stored` | sql | position moment sums (Σx, Σy, Σx², Σy², Σxy) re-aggregate exactly across buckets; mean/spread/bias are derived isomorphically against `zoneCentroid` (D368) | yes | spread size and bias per target ("pulls low-left on D16") |
| `miss-direction` | `board` + `intent-*` | sql (stored) / server (derived) | angle sectors are arithmetic against reference points TS binds as parameters (D368); derived intent needs the engine fold | no | direction of misses per target, inside/within/outside the intended ring band |
| `loose-darts` | `board` + `intent-*` (stored: sql; derived: server) | sql (stored) / server (derived) | SQL reads one row per dart with its landing point; TS classifies each by distance to the aimed bed, so geometry stays single-sourced (D368, D560) | yes | on-target, near-miss (within 20 mm) and loose share per target and its trend |
| `target-accuracy` | `intent-*` | sql (stored) / server (derived) | hit counts per target and ring | yes | hit rate per target/ring; strongest and weakest targets |
| `confusion` | `intent-*` | sql (stored) / server (derived) | intended × hit counts | no | where aims at a target actually land (e.g. D16 → D8/D7) |
| `scoring-trend` | `scoring` | sql | sums and counts per bucket; first-nine is the owner's first three visits per `LEG` or `EXERCISE_BLOCK` stage (section version 2, D385); score bands are exclusive bins, not cumulative thresholds (D369) | yes | 3-dart average, first-nine average, score bands (100+/140+/180) |
| `treble-rate` | `scoring` + `board` | sql | ring counts inside the scoring beds; counted per landed segment, not per aimed target — X01 and Score Training store no intent (D369) | yes | treble share of darts thrown at the scoring beds |
| `checkout-rate` | `checkout` | server | remaining score is a ladder fold (`checkout-visits.module.ts`); a chance is counted per visit, not per dart (D369) | yes | checkout % overall and by remaining-score band |
| `double-performance` | `checkout` | server | double attempts need remaining-before-dart (`double-attempt.module.ts`); counted per dart, keyed per double the remaining requires (D369) | yes | darts at double, hit rate per double, **favorite double** (best rate above a minimum sample) |
| `checkout-path` | `checkout` | server | route per remaining needs the fold | no | **preferred path by setup shot**: from remaining X, the route taken and how often it finished |
| `large-target-accuracy` | `intent-inferred` (501) | server | needs the remaining-score fold and the aim resolver | yes | per treble aim (`TREBLE:20/19/18`): treble, single, left/right neighbour or elsewhere; the switch count off T20 |
| `aim-drift` | `intent-inferred` (501) | server | needs the remaining-score fold and the aim resolver | yes | bias and spread of the landing from the aim point, per basis, aim and dart in the visit ("my first dart drifts left") |
| `double-accuracy` | `intent-inferred` (501) | server | needs the remaining-score fold and the aim resolver | yes | hit rate per finishing double (and bull), each miss by band (inside/within/outside) and compass sector |
| `double-preference` | `intent-inferred` (501) | server | needs the remaining-score fold and the aim resolver | yes | per finishing double: how often it was left, how often split away from, beside its attempts and hits |
| `setup-success` | `intent-inferred` (501) | server | needs the remaining-score fold and the aim resolver | yes | setup-dart hit rate per basis and aim kind; share of open visits that leave a good leave |
| `bust-rate` | `checkout` | server | bust is a fold outcome; the shared double-out rule only — a ruleset's early-bust forfeit (121's final-visit rule, TUOD's one-dart rule) is not counted (D369) | yes | busts per remaining-score band |
| `leg-stats` | `leg` | server | finished legs need the checkout fold; `v_player_leg_facts` has no winner column and counts lost 1v1 legs and the abandoned final leg as legs, which breaks "darts per leg"/"best leg" (D369) | yes | darts per leg, best leg (with its session, version 2, D397), distribution |
| `ladder-progress` | `ladder` | server | target per attempt is a ladder fold | yes | highest target reached, success rate per target band, recovery after a miss |
| `session-result` | any | sql | rule-free components (`counted_score`, `dart_count`, `turn_count`, min/max per bucket); PB direction per game (`RESULT_DIRECTION`, D367); the best per-session average as a `points`/`darts` pair with its date (`bestAverage`, section version 2, D390) | yes | the session's game-specific result with the personal-best line, where the game's headline is a pure function of the rule-free components |
| `completion` | any | sql | status counts per bucket | yes | abandon rate; where the player quits (progress and score state at quit); "never started" separated |
| `volume` | any | sql | counts and durations | yes | sessions, darts, time; standalone vs routine split |

`Requires: intent-*` is `{ anyOf: ["intent-stored", "intent-derived"] }`
(D370 decision 5) — a section declaring it is offered on both families, and
`SectionMeta.siteByTag` picks `server` for a game carrying `intent-derived`
(Singles Training, Shanghai, Around the Clock) while every `intent-stored`
game (Doubles Training, Bob's 27) keeps the `sql` site from phase 2.
`sectionSite(meta, gameTypeKey)` is the one place that resolves it, read by
both the service dispatcher and the client's chunking choice.

The five `intent-inferred` sections are gated to 501 by `games` and read the
X01 checkout fold through the session walker (`x01-inferred-darts.module.ts`),
bounded by `MAX_FOLD_DARTS` like the checkout family (D555). A session whose
snapshot does not decode, or holding any dart without coordinates, is skipped
whole and counted in `skippedSessions`. Rules, `LEAVE_RANK` and
`isGoodLeave` live in `x01-aim-candidates.module.ts`; `AMBIGUITY_RATIO =
0.75` and `resolveAim` in `x01-aim-resolution.module.ts`. A change to any of
them bumps the `version` of every section that reads the resolver.

`completion` is the only section with `includesAbandoned = true`.
`session-result`, `completion`, `volume`, `heatmap`, `target-accuracy`,
`confusion`, `grouping`, `miss-direction`, `loose-darts`, `checkout-rate`,
`double-performance`, `checkout-path`, `bust-rate`, `leg-stats`,
`ladder-progress`, `scoring-trend`, `treble-rate`, `shanghai-count`,
`atc-darts-per-target` and `bobs27-survival` are built (phase 1 + 2 + 3 + 4),
as are the five `intent-inferred` sections (D555); every other row above is
planned.

## 1.1 Loose darts

A dart with an aim (stored: Doubles Training, Bob's 27; derived, §1.2: Singles
Training, Shanghai, Around the Clock) is classified by where it lands relative
to the aimed bed (D560):

| Class | Rule |
| ----- | ---- |
| `on-target` | the dart hit the aim: the hit pair equals the aimed pair, or `isAimHit` for a `NUMBER`/`BULL` aim |
| `near-miss` | a miss that landed within `NEAR_MISS_MM` (20 mm, inclusive) of the nearest point of the aimed bed, inside or outside it, off the board included |
| `loose` | a miss that landed farther than that |

Distance is `distanceToAim` (`lib/game/board/aim-distance.module.ts`) over the
shared board geometry, so SQL carries no second copy of it:

| Aim | Measured to |
| --- | ----------- |
| `DOUBLE`, `TREBLE`, `INNER_SINGLE`, `OUTER_SINGLE` | the wedge of that number between the ring's two radii |
| `SINGLE` | the nearer of the two single bands |
| `NUMBER:n` | the whole wedge of `n` across every ring |
| `INNER_BULL`, `OUTER_BULL` | that bull ring |
| `BULL:25` | the whole bull disc |

A hit with no recorded landing point is still `on-target`. A miss with no
landing point cannot be measured: it counts in the bucket `sampleSize` and in
none of the three counts. The stored-aim path reads one row per dart
(`findIntentLandings`), so a range above `MAX_LANDING_DARTS` (50,000 darts) is
refused as `VALIDATION_FAILED`. The derived-aim path is bounded by
`MAX_FOLD_DARTS` as before. Changing the threshold or the rule bumps the
section `version` (now 2).

## 1.2 Derived intent

For `intent-derived` rulesets (Singles Training, Shanghai, Around the Clock)
the aimed target is the engine's own active target immediately before the
dart: each engine exports `activeTargetOf(state, config)`, and its reducer
calls it, so the aim is never a second implementation of "what was this dart
aimed at" (D370 decision 1). The target maps to an aim key:

| Game | `NUMBER` target | `BULL` target |
| ---- | --------------- | ------------- |
| Singles Training (V1–V4) | `NUMBER:n` (any ring) | `BULL:25` (either ring); never reached in a V4 run without the bull |
| Shanghai (V1–V4) | `NUMBER:n` (a timed V4 game walks its range again each run) | never reached |
| Around the Clock, `segmentRule = ANY` | `NUMBER:n` | `BULL:25` |
| Around the Clock, `segmentRule = OUTER_SINGLE` | `OUTER_SINGLE:n` | `BULL:25` |

A `TREBLE` target maps to `TREBLE:n`. No derived game yields one today, but
`aimPairFor` handles it rather than letting it fall into the `NUMBER` row.

For Singles Training every ring on the current number is a valid aim (D367),
unlike Shanghai/Around the Clock where the active number also changes across
the visit. It is recovered by folding the session's facts through the
engine — the same pure engine the play page runs — in the `server` site, over
a bounded range. It is never written back as stored intent.

The fold is single-seat over the owner's own darts (D370 decision 3): every
reducer in scope is per seat (`foldSeatStates`), and `v_stats_dart_facts`
carries only the owner's own darts, so the walker (`foldSeatSteps`,
`derived-aims.module.ts`) builds a one-seat config off the decoded snapshot
with a synthetic seat and never reads the session's stored `seats` — a
seatless historical snapshot folds exactly the same as one that named real
seats. The checkout-family fold (`x01-checkout-sessions.module.ts`) does the same for 121 and TUOD, so routine game steps, which store no `seats`, are counted (D413). The synthetic seat has the shape of a real solo
seat — `sideKey` `"A"`, as `session.service.ts` seats a solo participant —
so no `sideKey` exists in the fold that a stored seat cannot have (2026-09-30,
issue #633).

A session the fold cannot honestly replay contributes nothing, rather than
being guessed at (D370 decision 4): it is skipped when it has no snapshot, the
snapshot does not decode, its fold row count differs from
`v_stats_session_facts.dart_count` (a dart without coordinates would shift
every later aim), or the reducer throws (a dart fed after a terminal state).
Skips are counted in the result as `skippedSessions`, an optional field on
every server-site `Series` response, so a card can say "N sessions could not
be replayed" rather than silently under-counting.

The X01 checkout folds (`ladder-progress`, `checkout-rate`,
`double-performance`, `checkout-path`, `bust-rate`, `leg-stats`) count a
session whose stored snapshot no longer decodes the same way (D439). A session
that never stored a snapshot is not counted: nothing was lost to drift.

---

# 2. Game Pages

Order is the page order. Every page also lists its sessions with a link to the
replay route (`02-Replay.md`).

| Game (ruleset family) | Sections |
| --------------------- | -------- |
| **501** | scoring-trend, large-target-accuracy, aim-drift, checkout-rate, double-accuracy, double-preference, setup-success, bust-rate, leg-stats, heatmap, session-result, completion (`PAGE_ORDER_OVERRIDES`, D555) |
| **121** | ladder-progress, checkout-rate, double-performance, checkout-path, bust-rate, heatmap, session-result, completion, volume |
| **Ten Up One Down** | ladder-progress, checkout-rate, double-performance, checkout-path, bust-rate, heatmap, session-result, completion, volume |
| **Score Training** | scoring-trend, treble-rate, heatmap, completion |
| **Singles Training** | `training-result`, target-accuracy (per ring), confusion, miss-direction, loose-darts, heatmap, session-result, completion, volume |
| **Doubles Training** | `training-result`, target-accuracy (per double; favorite and weakest double), confusion, grouping, miss-direction (inside vs outside the wire), loose-darts, heatmap, session-result, completion, volume |
| **Bob's 27** | target-accuracy (per double), `bobs27-survival`, confusion, grouping, miss-direction, loose-darts, heatmap, session-result, completion, volume |
| **Shanghai** | target-accuracy (per number and ring), `shanghai-count`, points-per-round via session-result, confusion, miss-direction, loose-darts, heatmap, completion, volume |
| **Around the Clock** | `atc-darts-per-target`, target-accuracy, confusion, miss-direction, loose-darts, heatmap, session-result, completion, volume |
| **Ace** | target-accuracy (per drawn target, D563), miss-direction, loose-darts, heatmap, completion |

Score Training renders a dedicated layout on `/statistics` (`ScoreTrainingStatsOverview.astro`) instead of the generic cards: an ordered list of self-fetching section components. Built so far: `scoring-trend` as the score-trend section (reads the page-level Period select Last 30 Days / Last 90 Days / Last Year / All Time, shared by every section, D386; period 3-dart and first-nine averages with percent change vs the preceding equal period; no band counts), plus a "Personal best" (one blue hero card, `ComparisonHeroCard` over `heroTiles`: the 3-dart average large, first nine and personal best inset; the chart draws 3-dart bars, the last period lit, with first nine as a line over them, 2026-12-11; earlier square cards, D404): the highest single-session 3-dart average and the date it was set, from one all-time un-bucketed `session-result` request made on mount only — a per-session ratio, so a 5-minute and a 100-visit session compare fairly (D390). First nine is the owner's first three visits of each `LEG` or `EXERCISE_BLOCK` stage. `heatmap` as the heatmap section (`GameHeatmapSection.astro`): one un-bucketed request over the period's current span only (the trend's boundary to now; all time from the trend's all-time start), no target, rendered as a density layer — radial stamps per 5 mm cell accumulated on a canvas and recoloured blue→green→yellow→red — through `StatsDensityHeatmap.astro` rather than per-cell squares (D387). `treble-rate` is not rendered on Score Training (D404). Score Training has no `session-result` section: sessions differ in length and mode, so a mean score across them says nothing (D402). `completion` as the session-result doughnut (`GameCompletionSection.astro`, a `Chart.astro` doughnut): a square glass card in the overview's 2x2 grid with a thick ring (cutout 34%, D402), of completed (green) against abandoned (red) games, with the abandon rate as abandoned over started; never-started sessions are never shown or counted (D401). `volume` has no Score Training section (D401). The replay list is its own section (`gameSessionList()`, `GameSessionList.astro`): completed sessions only, 10 per page with previous/next over the current period, each a card like the game cards with a play icon that grows into its replay (D414, 2026-10-05), inside a glass container (`ReplayCard.astro`, reusable across statistics pages, D401). Dartless sessions are left out of the list (D405). Page order: hero card, scoring-trend chart, heatmap, replay; no session result (2026-12-11). Temporarily, the Routines tab and every game not named below show a placeholder on `/statistics` (D385). 121, Ten Up One Down, Singles Training, Shanghai, Around the Clock and Bob's 27 render the session-result donut, the heatmap and the replay list (`HeatmapStatsOverview.astro`, `HEATMAP_ONLY_LAYOUTS`, D406, D407, D410): the same `GameCompletionSection` donut (same design and logic, in the left cell of a two-column grid above the heatmap, D411), `GameHeatmapSection` and `GameSessionList` as Score Training, resolved from the page-level game and period; their captions show darts and minutes, the 3-dart average being Score Training's alone. Doubles Training and Bob's 27 add a target picker ("All targets" plus D1..D20 and the bull, `heatmap-targets.ts`); a pick sends `target`, one request per target, and a game change resets it. 121 adds a "Personal best finish" card (`PersonalBestFinishCard.astro`) in the right cell beside the donut: one all-time un-bucketed `ladder-progress` request on mount only, the highest `maxTarget` minus one, `—` until one exists (D412). Singles, Shanghai and Around the Clock show the pooled heatmap with no per-target filter, since their aim is derived and `target` is rejected there (deferred). Doubles Training renders its own layout (`DoublesTrainingStatsOverview.astro`, `DOUBLES_TRAINING_LAYOUTS`, D561): a DOUBLES card (`DoublesTrainingCard.astro`: closed, a blue hero card with the favourite double's hit rate; open, one inset row per double, 2026-12-11; no session result), the heatmap with its target picker and the replay list. The card joins `target-accuracy`, `miss-direction` and `loose-darts` over the page Period select, one row per double with darts plus the double bull: hit rate (from 10 darts), misses left/right (sectors 5-7 and 1-3) and high/low (0 and 4), inside/within/outside the wire, and near miss against loose darts (D560). Its headline is the favourite double, the highest hit rate among rows of 30 darts or more. Singles Training, Shanghai, Around the Clock, Bob's 27 and Baseball Darts render `TrackGamesStatsOverview.astro` (D562): the completion tile, three tiles (best, most failed and weakest three targets among rows of 30 or more darts), a per-target table with a target/hit-rate sort toggle over the page Period, the heatmap and the session list; rows come from `target-accuracy`, `miss-direction` and `loose-darts` joined by target key. Baseball's aim is derived (D0572): each owner dart aims at its inning's number, three darts an inning (`derived-aims.module.ts`, via the engine's `activeTargetOf`); its targets are 1 to 9, with no bull. Ace renders `AceStatsOverview.astro` (`ACE_LAYOUTS`, D563): the completion tile, three tiles against the preceding period of equal length (target hit rate; drift, the largest of the left/right/high/low miss shares, named; near miss share of near and loose misses), each change in points shown once both periods have 30 or more in that share's whole, then the Track targets card over Ace's targets (1 to 20 and the bull), the heatmap with its target picker and the session list. Ace's aim is derived: each owner dart aims at its round's drawn target, three darts a round (`derived-aims.module.ts`). Fives has no aimed target; it renders its own layout (below). 121 (V1 and V2) and Ten Up One Down render the Checkout layout (`CheckoutStatsOverview.astro`, `CHECKOUT_LAYOUTS`, D0565): the completion tile; four tiles over the page Period against the preceding period of equal length (finish rate over `ladder-progress` goes, highest target, recovery rate, bust rate over `bust-rate` visits; a change from 30 in both periods, none for All Time); cards for finish rate by target range (bands of 20 from the start score, 121 or 41, to 170), double hit rate (`double-performance`) and routes at a chosen target (`checkout-path`); then the heatmap and the session list. Cricket (V1, V2), Tactics (V1, V2) and Mickey Mouse render the Marks layout (`MarksStatsOverview.astro`, `MARKS_LAYOUTS`, D0566): the completion tile; four tiles over the page Period against the preceding period of equal length from the `marks` section (marks per round, effective marks × 3 over darts as on the game screen; darts to close out, mean closing dart over close-outs; wasted darts; win rate over finished 1v1 games, "Solo games only" without one, "No darts yet" with no darts; a change from 30 in both periods' denominators, none for All Time); OBJECTIVES (marks and darts landed per objective) and RING MIX (single, double and treble share of effective marks, from 10 marks) cards; a points-per-round tile, 1v1 only; then the heatmap and the session list. Killer, Follow the Leader and Prisoner render the Elimination layout (`EliminationStatsOverview.astro`, `ELIMINATION_LAYOUTS`, D0569): the completion tile; Win rate (wins over finished games) and three game tiles over the page Period against the preceding period from the `elimination` section (Killer: Darts to Killer over Killer games, Darts per life taken, Lives lost per game; Follow the Leader: Match rate over match visits, Darts per match, Lives lost per game; Prisoner: Advance rate and Prison rate over darts, Numbers completed per game; a change from 30 in both periods' denominators, none for All Time); a MATCH RATE BY BED card for Follow the Leader (Single, Double, Treble, Bull; a rate from 10 visits) or a DART RESULTS card for Prisoner (each result's share of darts), none for Killer; then the heatmap and the session list. Fives renders the Fives layout (`FivesStatsOverview.astro`, `FIVES_LAYOUTS`, D0571): the completion tile; four tiles over the page Period against the preceding period from the `fives` section (Win rate over finished games, Scoring visit rate over visits, Points per visit, Visits per win over wins; a change from 30 in both periods' denominators, none for All Time); a VISIT OUTCOMES card (Scored, No five, Void, Bust: each outcome's visits and share of visits, the four summing to all closed visits); then the heatmap and the session list. Bull 500 stays heatmap-only until it has a play route.

501 drops `treble-rate` (it counts landed trebles, so a T19 thrown at T20
reads as a treble; `large-target-accuracy` replaces it), `volume`,
`checkout-path` and `double-performance` (`double-accuracy` replaces it; two
definitions of a double attempt on one page would disagree) through
`excludedGames` (D555). The live in-game checkout % keeps `classifyDart`.

X01 and Score Training carry no `grouping`/`miss-direction`/`loose-darts`: they
store no intent (`00-Overview.md` §3); 501's inferred aim is served by its own
five sections, not by these. Singles Training, Shanghai and Around
the Clock carry `miss-direction`/`loose-darts`/`target-accuracy`/`confusion`
(derived, `server`) but never `grouping`: a whole-number aim has no aim
point, so a spread around the wedge measures ring choice, not skill (D370
decision 6).

## 2.1 Game-specific sections

**501 page layout (D558).** 501 renders `X01StatsOverview.astro` (`X01_LAYOUTS`), not the heatmap-only layout: an averages row (`scoring-trend` 3-dart average and first nine, `leg-stats` darts per leg) and a tiles row (`checkout-rate`, `bust-rate`, best leg from an all-time `leg-stats` read), then the heatmap and the session list. Completion is not shown. Each value compares with the preceding equal period: `scoring-trend` from one bucketed request over the doubled `trendWindow`, the three server-computed sections (`checkout-rate`, `bust-rate`, `leg-stats`) from two unbucketed requests, the current and the preceding window, because the cache chunks a server section by its bucket unit and a day-bucketed doubled window would be one request per day per section (no comparison for All Time); best leg ignores the Period and respects the variation. The treble accuracy (`large-target-accuracy`) and aim drift (`aim-drift`) sections show as `AimCardSection`s under the tiles (headline on the card, breakdown in the overlay), each reading its own un-bucketed period read through `aimSection()`; the largest `skippedSessions` among them shows as one data-quality line. The doubles (`double-accuracy`), double preference (`double-preference`) and setup (`setup-success`) sections show as the same cards, so all five aim sections are on the page. The five render as panels of one aim analysis card (`AimAnalysisCard.astro`): a `Toggle` picks the stat, the closed card shows its headline, caption and a drawing of its own table, and tapping opens that stat's overlay table (D0579); the 501 heatmap gains an aim picker ("All aims" plus the distinct aims of an un-bucketed `aim-drift` read for the period and variation), whose pick is sent as the heatmap `target` (D555).

**501 variation filter (D556).** The `variation` parameter (`00-Overview.md` §5) applies to every 501 section on the page, the aim-filtered heatmap and the session list: each reads only sessions whose `COALESCE(configuration->>'starting_score', 501)` equals the selected variation, `501` by default. It is a read-time filter on the stored starting score, not a section tag or a stored column; routine-step reads (§3) are exempt because a step key never mixes configurations. Entries come from `GET games/501/variations`.

**501 standard-rules filter (D0648).** Every 501 section and heatmap reads only sessions whose snapshot says straight in, double out and no clock; a missing key counts as standard, so each V1 and V2 session does. Double in, master in, master out, straight out and Speed 501 would otherwise change what an average, a bust or a checkout attempt means. The session list, its count and the variation list keep every session.

`SectionMeta.games` gates each of these to exactly the named game(s), on top
of its tags (D370 decision 10); `PAGE_ORDER_OVERRIDES` places `shanghai-count`
and `session-result` in Shanghai's page order (decision 11). The five
`intent-inferred` sections are gated to 501 the same way; their rows sit in §1,
their metrics at the end of this section.

| Section | Game | Site | Reason for site | Insight |
| ------- | ---- | ---- | ---------------- | ------- |
| `bobs27-survival` | Bob's 27 | server | resolved-visit fold over `doublesPath()`, grouped by config | the double where runs die; running-score curve per session |
| `shanghai-count` | Shanghai | server | a Shanghai is S+D+T of the *active* number in one visit, and the active number is itself a fold — a SQL pattern over three darts would risk counting the wrong number (D370 decision 12) | Shanghai (S+D+T in one round) frequency per bucket |
| `marks` | Cricket, Tactics, Mickey Mouse | server | marks, points and the winner come from each game's own `foldMarks` rules over both seats in play order; the opponent's darts come from `v_game_replay`, so no SQL over the owner's darts alone can produce them (D0566) | marks per round, darts to close out, wasted darts, 1v1 win rate and points per round; marks per objective and ring mix |
| `elimination` | Killer, Follow the Leader, Prisoner | server | lives, Killer status, the standing target and prisoners come from each game's own fold over both seats in play order; the opponent's darts come from `v_game_replay` (D0569) | win rate, darts to Killer, darts per life taken, lives lost per game; match rate and darts per match, by bed; advance and prison rate, dart results, numbers completed per game |
| `fives` | Fives | server | a void, a bust and the winner come from `foldFivesState` over every seat in play order (the first seat on exactly 51 ends the game); the opponent's darts come from `v_game_replay` (D0571) | win rate, scoring visit rate, points per visit, visits per win; visit outcomes (scored, no five, void, bust) |
| `atc-darts-per-target` | Around the Clock | server | darts-per-target needs the fold's own clear/lap/`COMPLETE` transitions | darts needed per target; slowest targets |
| `training-result` | Singles Training, Doubles Training | server | the headline (training points, doubles hit) is a fold outcome, not a sum of `turns.total_score`; board-captured sessions only, as for every dart fold (D396) | best, mean and session count per config group; the personal best |

Metrics (all additive; grouped by `configGroupKey`, D370 decision 13):

- **`shanghai-count`**: `{ sessions, shanghais, byRound: Record<number, count> }`
  per bucket; `byRound` is keyed by the active number the Shanghai landed on,
  which equals the round on a 1–20 session (D495). A Score-only session
  (`instantWin` off) can never end on a Shanghai and is left out of
  `sessions`. `configSensitive: []` — Shanghai V1–V4 pool (Hard mode changes
  scoring, not the Shanghai rule; a timed V4 game is always score-only and so
  left out).
- **`marks`**: `{ darts, marks, wasted, rings: { single, double, treble },
  objectives: { key, marks, darts }[], closeOuts: { games, darts }, duel: {
  games, wins, darts, points } }` per bucket, for the owner's seat only.
  `marks` are effective marks (capped at 3 per objective, the game screen's
  "Marks / round" numerator); a wasted dart adds no effective mark and no
  points; `rings` holds effective marks by the ring of the dart that added
  them (outer bull single, inner bull double); `objectives` follow the game's own order (`"BULL"`,
  `"DOUBLES"`, `"TRIPLES"` by name) and merge by `key`; a close-out is a seat
  with every objective closed, its darts the closing dart's number; a timed
  session (`CRICKET_V3`) counts every finished run as a close-out and sums all
  other counts over its runs (D0664); `duel`
  counts two-seat sessions only, `games` the finished ones and `wins` those
  the owner won. A session whose snapshot does not decode, with no single
  `PLAYER` seat (the owner), or whose fold throws is skipped and counted in
  `skippedSessions`. `configSensitive: []`.
- **`elimination`**: `{ games, finished, wins, darts, livesLost, killer: {
  killerGames, dartsToKiller, livesTaken }, followTheLeader: { matchVisits,
  matched, matchDarts, byBed: { SINGLE, DOUBLE, TREBLE, BULL: { visits,
  matched } } }, prisoner: { advance, advanceAndCapture, capture, prison,
  miss, reached } }` per bucket, for the owner's seat only. `games` and
  `finished` are sessions, `wins` finished sessions the owner's side won,
  `darts` owner darts, `livesLost` starting less final lives (Prisoner 0).
  `dartsToKiller` sums the engine's first `dartsToKiller` over `killerGames`.
  A match visit is an owner turn, not a keep, at a standing target the owner
  did not set; it is matched when any dart lands in the target's bed
  (`bedOf`/`sameBed`), and `matchDarts` counts to the first match. Prisoner
  darts are classified by `prisonerDartResults`; `reached` is the target less
  one (20 once completed). Skips as for `marks`. `configSensitive: []`.
- **`fives`**: `{ games, finished, wins, visits, scoringVisits, voids, busts,
  points, winVisits }` per bucket, for the owner's seat only, copied from the
  owner seat of `foldFivesState`. `games` and `finished` are sessions, `wins`
  finished sessions the owner's side won; `visits`, `scoringVisits`, `voids`,
  `busts` and `winVisits` are visits (closed visits only; `winVisits` sums
  visits of won sessions); `points` is fives points booked. A visit that is
  both void and over 51 is a void. "No five" is derived as `visits −
  scoringVisits − voids − busts`. Skips as for `marks`. `configSensitive: []`.
- **`training-result`**: `Record<configGroupKey, { sessions, total, best }>`.
  The headline is the last fold step's `totalPoints` (Singles Training; the
  best run under `SINGLES_V5`, D0654) or the
  count of different targets hit (Doubles Training; every hit for the timed
  `DOUBLES_TRAINING_V3`, whose runs repeat); `sessions`/`total` sum and `best`
  takes the max, so the mean (`total / sessions`) is derived client-side and
  higher is better for both games. `configSensitive: ["ruleset_version_key",
  "difficulty", "scoring_mode", "mode", "target_set", "duration_value"]` — Hard/Extreme, Accuracy
  and 180 runs never blend into one personal best (D396). `mode` is set for
  `DOUBLES_TRAINING_V2` (D0647) and `DOUBLES_TRAINING_V3`, `duration_value`
  for `DOUBLES_TRAINING_V3` only (D0659), and
  `target_set` for `SINGLES_V4` (D0651) and `SINGLES_V5` only, so Hard and
  Challenge, and 1–20-only and
  bull runs, stay apart and older group keys do not change (2026-12-24).
- **`atc-darts-per-target`**: `Record<configGroupKey, Record<TargetKey, {
  darts, cleared }>>`. A dart counts against the aim before it; a target
  *clears* when the fold moves past it (next path index, a lap, or
  `COMPLETE` — a V2 step-back is not a clear). Darts on a target never
  cleared stay in `darts`, the true cost of that target. Darts per target is
  `darts / cleared`, derived client-side. `configSensitive:
  ["ruleset_version_key", "difficulty", "segment_rule"]`.
- **`bobs27-survival`**: `Record<configGroupKey, { runs, completed,
  reached: Record<TargetKey, runs>, died: Record<TargetKey, runs>,
  scoreAfter: Record<TargetKey, { runs, sum, min, max }> }>`. `reached`/`died`
  are counted at the target whose visit resolved (`died` only when the seat
  status is `LOST`); `scoreAfter` is the score once that visit resolved.
  `completed` counts a session whose last step's seat status is `WON`.
  `configSensitive: ["ruleset_version_key", "start_score",
  "miss_penalty_multiplier", "bull_hit_value"]`.

501 inferred-aim metrics (D555). Each is `AimCountMetrics =
Record<rowKey, Record<field, number>>` per bucket, merged across chunks by
summing (`mergeCountRecord`); a row key joins its parts with `|`. `<aim>` is
an inferred aim key (`TREBLE:n`, `SINGLE:n`, `DOUBLE:n`, `INNER_BULL:25`,
`OUTER_BULL:25`, `WIRE:a-b`); `<resolution>` is `SOLE` or `NEAREST`; `<basis>`
is `LARGE_TARGET`, `ROUTE`, `SETUP`, `FINISH` or `SPLIT`. An ambiguous dart
has `aim: null`, `hit: false` and its nearest candidate's basis; it is never in
an aim row. It is a disclosure for each section whose question it affects, and
adds `AMBIGUOUS: { darts: 1 }` once to each of them:

- `large-target-accuracy`: its nearest basis is `LARGE_TARGET`;
- `double-accuracy`: its nearest basis is `FINISH`;
- `double-preference`: it has a `FINISH` candidate (cases B and C), whatever
  its nearest basis; it also adds to `<finish>|STATE` (`left` 1 on the visit's
  first dart, `splitAway` 0) and to no `<finish>|<resolution>` row;
- `setup-success`: its nearest basis is `ROUTE`, `SETUP` or `SPLIT`;
- `aim-drift`: always.

So one dart can appear in more than one section's `AMBIGUOUS` row. A bucket holding only `AMBIGUOUS` (or
`STATE`) rows is kept, so chunks merge losslessly. All five are
version 1 and `configSensitive: []`; `sampleSize` is the resolved darts
(`double-preference`: the `FINISH` attempts).

- **`large-target-accuracy`** (basis `LARGE_TARGET`): `<aim>|<resolution>` →
  `{ darts, trebles, singles, neighbourLeft, neighbourRight, other }`.
  `singles` is either single ring of the aim's number; a neighbour is any
  ring of the number before (`neighbourLeft`) or after (`neighbourRight`) it
  in `SECTOR_ORDER`; the number's double, the bull and `MISS` are `other`.
- **`aim-drift`** (every resolved dart, hits included):
  `<basis>|<aim>|<dartNumber>|<resolution>` → `{ n, sumDx, sumDy, sumDxDx,
  sumDyDy, sumDxDy }`, `(dx, dy)` = landing − `aimPoint(aim)` in mm.
- **`double-accuracy`** (basis `FINISH`, aim `DOUBLE:n` or `INNER_BULL:25`):
  `<aim>|<resolution>|HIT` or
  `<aim>|<resolution>|MISS|<INSIDE|WITHIN|OUTSIDE>|<sector>` → `{ darts }`.
  The band is the double ring (the inner bull's disc for the bull) by radius
  (`radialClass`); `sector` is 0–7, `missSector` of the offset from the aim
  point, as in `miss-direction`.
- **`double-preference`** (every dart with a `FINISH` candidate, cases B and
  C): `<finish>|STATE` → `{ left, splitAway }`, `left` counting the visit's
  first dart and `splitAway` the darts resolved to the other candidate;
  `<finish>|<resolution>` → `{ attempts, hits }` for darts resolved to the
  finish. `<finish>` is `DOUBLE:n` or `INNER_BULL:25`.
- **`setup-success`** (bases `ROUTE`, `SETUP`, `SPLIT`):
  `<basis>|<kind>|<resolution>` → `{ attempts, hits }`, `<kind>` the aim's
  `InferredAim.kind` (`TREBLE`, `SINGLE`, `DOUBLE`, `BULL`, `OUTER_BULL`,
  `WIRE`); and `VISITS` → `{ visits, goodLeaves }` over visits that end open
  (not finished, not bust) with the last dart's basis not `LARGE_TARGET`,
  `goodLeaves` counting those whose remaining is a good leave (`isGoodLeave`).

## 2.2 Ruleset versions

Versions that change scoring or difficulty (Singles V1–V4, Shanghai V1–V4, 121
V1/V2, Around the Clock V1/V2) put `ruleset_version_key` in `configSensitive`:
results are grouped or filtered per version, never blended. `configSensitive`
governs **result-shaped** sections — `session-result` and `ladder-progress`,
whose headline result depends on which version's rules produced it (D369).
The checkout family, `scoring-trend`, `treble-rate` and `leg-stats` are
**fact-shaped**: a dart at remaining 32 or a landed treble is the same fact
under any ruleset version, so those sections pool versions instead (D369
decision 9).

---

# 3. Routine Sections

The Routines tab's own registry, `ROUTINE_SECTIONS`
(`lib/stats/section-registry.ts`, D372 decision 6), sits beside `SECTIONS`.
An entry is a `RoutineSectionMeta`: `SectionMeta`'s fields, with `id` a
`RoutineSectionId` (disjoint from the game-only `SectionId`), `requires: []`
(no tag gates one) and `surface` (`routine` or `step`). A response is a
`RoutineSeries<M>`: `Series<M>` with that `sectionId`.

| Section | Surface | Site | Reason for site | Bucketable | `includesAbandoned` | Metrics |
| ------- | ------- | ---- | --------------- | ---------- | ------------------- | ------- |
| `routine-volume` | routine | sql | counts, duration sums and extremes per bucket | yes | no | `runs`, `durationSeconds`, `minDurationSeconds`, `maxDurationSeconds`, `darts` |
| `routine-completion` | routine | sql | status counts per bucket | yes | yes | `completed`, `abandoned`, `neverStarted`, `stepsCompletedAtAbandon: Record<n, runs>` |
| `step-volume` | step | sql | counts and durations; non-game steps only (a GAME step's own `volume` covers it) | yes | no | `sessions`, `durationSeconds`, `darts` |
| `step-result` | step | server | per-kind metrics need the exercise engine's fold (§3.1); non-game dart steps only | yes | no | `metrics`, `headlineMin`, `headlineMax`, `sessions`, `skippedSessions` |

- Runs bucket by the activity's `completed_at`, step sections by the
  session's.
- A run with no step session is "never started" (`00-Overview.md` §9): it
  counts in `neverStarted`, not `abandoned`, and stays out of
  `stepsCompletedAtAbandon`, which counts started abandons only.
- Durations are whole seconds on the wire: a minutes float does not re-add
  exactly across chunks (`00-Overview.md` §5.1). The client converts.
- **Page lists:** a routine shows `routine-volume`, `routine-completion`
  (`sectionsForRoutine()`). A step's list is `sectionsForStep(step)`: a GAME
  step shows exactly `sectionsForGame(gameTypeKey)` — its game's own
  `volume` covers the step, so `step-volume` is not added; a non-game step
  whose exercise type and ruleset version resolve to a dart exercise kind
  (`dartExerciseKindOf`, §3.1) shows `step-result`, `step-volume`; any other
  non-game step shows `step-volume` only. Warm-Up
  throws no darts, so it gets `step-volume` only; it is told apart by its
  exercise type, not its input mode.

## 3.1 Step result

`STEP_METRIC_SPECS: Record<DartExerciseKind, StepMetricSpec>`
(`modules/stats/step-metrics.module.ts`, D372 decision 7) is the one
definition of each kind's metrics: their keys, their merge (`sum`, `max` or
`min`; a `min` metric is supplied only by sessions that earn it, so its key can
be absent), the headline and its direction, and the rate pairs the client divides.

A kind is usually an exercise type key, but it is a **composite** wherever one
exercise type ships several ruleset versions whose metrics differ. `SWITCHING`
alone is not a kind: its two rulesets read as `SWITCHING:STANDARD`
(`SWITCHING_V1`, headline points) and `SWITCHING:CHAIN` (`SWITCHING_CHAIN_V1`,
headline best chain). `section-registry.ts`'s
`dartExerciseKindOf({ exerciseTypeKey, exerciseRulesetVersionKey })` is the one
place that mapping is written down; it returns `null` — never throws — for a
GAME step, a dartless exercise or a kind this build does not know, so a session
stored under a retired key still renders. A session that names no exercise
ruleset at all falls back to the type key, which is why a legacy `SWITCHING`
session still reads as `SWITCHING:STANDARD`. The composite key changes no cache
key — `exerciseKind` only selects `step-result`'s chunk merger, so
`STATS_SCHEMA_VERSION` is unaffected (2026-10-20).

| Kind | Metrics (merge) | Headline | Rates |
| ---- | --------------- | -------- | ----- |
| SWITCHING:STANDARD | points, darts, hits (sum) | points ↑ | hits/darts |
| SWITCHING:CHAIN | bestChain (max); sequences, darts, hits (sum) | bestChain ↑ | hits/darts |
| DOUBLE_PATTERN | hits, darts (sum) | hits ↑ | hits/darts |
| TARGET_SCORING | bestChain (max); darts, hits (sum) | bestChain ↑ | hits/darts |
| SCORE_THRESHOLD | beats, visits, darts (sum) | beats ↑ | beats/visits |
| BULLSEYE_CHECKOUT | checkouts, visits, darts (sum) | checkouts ↑ | checkouts/visits |
| BULL_UP | throws, bullseyes, bulls (sum) | bullseyes ↑ | bullseyes/throws, bulls/throws |
| CHECKOUT_SEQUENCE | points, checkouts, attempts, darts (sum) | points ↑ | checkouts/attempts |
| RANDOM_CHECKOUT | checkouts, attempts, darts (sum) | checkouts ↑ | checkouts/attempts |
| DOUBLE_DOWN | checkouts, attempts, darts (sum) | checkouts ↑ | checkouts/attempts |
| CRICKET_NUMBERS | closed, marks, hits, darts (sum) | closed ↑ | hits/darts |
| RANDOM_TARGETS | hits, rightNumbers, perfectVisits, darts (sum) | hits ↑ | hits/darts, rightNumbers/darts |
| HIT_COUNT | hits, darts (sum) | hits ↑ | hits/darts |
| SWITCHBLADE | points, darts, hits (sum) | points ↑ | hits/darts |
| DOUBLES_LOCK | bonus, locks, darts, hits (sum) | bonus ↑ | hits/darts |
| HALVE_IT | points, halvings, darts, hits (sum) | points ↑ | hits/darts |
| DOUBLES_SNAKES_LADDERS | finishRounds (min, finished runs only); highestLevel (max); rounds, finishes, darts, hits (sum) | finishRounds ↓ | hits/darts |

- `stepMetrics(kind, state, facts)` reads engine state the way the routine
  summary modal does: `routine-summary.module.ts`'s `summarise*` functions
  run on it, so the modal and the statistics page cannot disagree.
  Switching Standard's hits come from the same fact walk; Chain counts its
  own hits, so it reads engine state alone.
- The fold runs on the server (`step-result.module.ts`). `findStepFoldRows`
  reads `v_game_replay` joined to the step's sessions, each row tagged with
  the bucket its session's `completed_at` falls in. Per session:
  `stageOrder`, `rowsToTurns` and `replayFacts`
  (`modules/stats/replay.module.ts`), then the engine from
  `getDartExerciseEngineFactory(exerciseRulesetVersionKey)`, built with
  `create(configuration, facts)` over the session's own snapshot, its
  `state()` read by `stepMetrics`.
- It is bounded like any `server` section: `MAX_FOLD_DARTS` over the step's
  scoped `dart_count` (`findStepScopeDartCount`) before any fold row is read,
  fetched in client chunk windows (`00-Overview.md` §4).
- A session with no registered engine, whose engine throws (its own
  configuration decode included), or whose state lacks the kind's fields is
  skipped and counted in `skippedSessions`, never guessed.
- Per bucket: the merged metrics, plus `headlineMin`/`headlineMax` of the
  headline per session. Chunks re-aggregate exactly through
  `mergeStepResult`: metrics by their spec, extremes by `min`/`max` with
  `null` as the identity, session counts summed.

---

# 4. Skill Sections

The Routines tab shows what is trained, not which routine was played: one
section per skill, over every routine at once (D0668, 2026-12-25). A skill
section has its own route under `GET skills/`, takes no period and is not a
registry entry. Built so far: Doubles and Switching. The comparison and the
verdict of §4.1 are shared by every skill (`compareGroups()`).

## 4.1 Doubles

`getDoublesProgress()` over two reads of `v_game_replay` joined to
`v_stats_routine_step_facts`, plus the preferred-double fold.

- **A dart at a double** has `intended_zone_key = 'DOUBLE'` and an
  `intended_target_number`. Halve-It stores its any-double darts without a
  number, so they are left out.
- **Comparison:** the latest 300 darts against the 300 before
  (`SKILL_GROUP_DARTS`), by completion time, not by date. Below 600 darts
  every dart is one group and there is no verdict.
- **Verdict:** the median distance in millimetres from the centre of the
  intended double. `BETTER` from 3.5 mm closer (`SKILL_VERDICT_MM`),
  `WORSE` from 3.5 mm further, else `SAME`. The hit rate is the headline
  number, not the judge.
- **Drift:** the median horizontal and vertical offset of the latest group.
- **Best double:** the highest hit rate and the most hits, side by side,
  with no minimum number of darts.
- **Misses:** inside the double ring, outside it, or level with it on
  another number (`OTHER`, which also holds a miss without a landing point).
- **Preferred double:** the first double a player left and threw from in a
  checkout attempt of 501, 121, Ten Up One Down and the five checkout
  exercises whose engine state carries `remaining` and `attempts`
  (`CHECKOUT_EXERCISE_RULESETS`). An attempt the game itself starts on a
  double is left out. The fold reads the latest sessions that together stay
  within `MAX_FOLD_DARTS`.

## 4.2 Switching

`getSwitchingProgress()` over one read of `v_game_replay` joined to
`v_stats_routine_step_facts`: the latest `MAX_LANDING_DARTS` darts of the
exercises that change target ([pending:switching-split-by-aim], 2026-12-26).

- **Three aims, never mixed.** The exercise decides what counts as a hit,
  because the segment exercises store `TREBLE` (Switching, SwitchBlade) or no
  zone (Cricket Numbers) while any ring counts:

  | Aim | A hit is | Exercises |
  | --- | -------- | --------- |
  | Segment | the right number, any ring | Switching, SwitchBlade, Cricket Numbers |
  | Double | the exact double | Double Pattern, Random Targets |
  | Treble | the exact treble | Random Targets |

- **Double Pattern** counts here and in §4.1.
- **Verdict:** as §4.1. A segment is judged on the sideways distance to the
  middle line of the segment, because every height counts; a double or treble
  on the distance to its centre. A dart at the bull has no middle line and
  stays out of the distance.
- **Of which trebles:** the segment hits of the latest group that landed in
  the treble.
- **Dart in the visit:** the hit rate per dart number. The note naming the
  targets shows when each dart number had one target in at least 90% of its
  darts and the three differ, since the rates then compare targets as well.
- **Drift per number:** the median offset per target, over all darts read. A
  segment has sideways drift only, with the darts that landed on each
  neighbouring number; left and right are as the thrower sees them.
- **Full visits:** visits of exactly three recorded darts by number of hits.
  A Random Targets visit mixes aims, so it is left out here.
- **Random Targets** has its own card: singles (either ring), both bulls, and
  its visits with three hits.
- **Later:** switch darts against repeat darts; the hit rate after a miss.

---

# 5. Deferred

- **Career-wide doubles:** §4 covers routines only; standalone Doubles
  Training, Bob's 27 and X01 checkout darts could join it later.
- **Recreational-mode sections** (`QUICK_SCORE`, `DETAILED_DARTS`).
- **Dart-level sections for one non-game step** (heat map, per-target
  accuracy): additive later (D372 decision 13); §4 reads such darts across
  routines through `v_game_replay`. Comparisons across routines and adaptive-training
  statistics are deferred too.
