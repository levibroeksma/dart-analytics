---
id: pending
status: accepted
date: 2026-12-25
origin: contemporaneous
original-date:
tags: [frontend, home, api, chart]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Home daily average card is a compact chart with a darts-weighted week average

## Context and Problem Statement
Issue #1211 asks for the daily average card on Home (D0425) to read as a chart: today its CSS bars show heights but no values, and only the peak has a number. The week average the card should compare days against is not in the `GET /api/statistics/home` response.

## Decision Drivers
* The owner approved the drawn card on 2026-12-25 (Design System, Game Screens, "Home daily average").
* A day with a handful of darts must not weigh as much as a full practice day.
* The chart module (D0374) owns charts; the card should not draw its own.

## Considered Options
* A compact mode in the chart module, with the week average from the API
* The CSS bars with values added, averaging the seven days on the client

## Decision Outcome
Chosen option: "A compact mode in the chart module, with the week average from the API". `ChartSpec` takes `compact` (one accent series, no value axis or grid, each value written in its bar), `referenceLine` (a dashed amber line) and a series takes `highlighted`. The endpoint returns `weekAverage`, `3 × points / darts` over the seven local days, `null` without darts. The card shows one decimal everywhere.

### Consequences
* Good, because every day shows its value and the line is the true average of the week's darts.
* Good, because another compact card can reuse the mode.
* Neutral, because the line can sit off the plain mean of the seven bars when days differ in darts.

### Confidence
High — the owner approved the drawing; the weighting matches how every other average in the app is computed.

### Revisit When
A compact chart needs more than one series, or the owner wants another reference value.

### Confirmation
`tests/modules/ui/chart.module.test.ts` (compact bar chart), `tests/modules/stats/home-stats.module.test.ts` (weighted week average), `tests/lib/home/home-snapshot.data.test.ts` (`dailyChart`).

## Pros and Cons of the Options
### A compact mode in the chart module, with the week average from the API
* Good, because the weighting uses the darts, which only the server has.
* Bad, because the Home page now loads Chart.js, lazily, after the page itself.

### The CSS bars with values added, averaging the seven days on the client
* Good, because it needs no API change and no Chart.js on Home.
* Bad, because the average would weigh every day the same.

## Evidence / More Information
Decided: 2026-12-25. Issue #1211. Design System artifact: `Game Screens.html` § Home daily average.
