<!--
status: canonical
scope: frontend/style-guide
read-when: any UI/component work — tokens, primitives, typography, motion, accessibility
updated: 2026-12-27
-->

# Frontend Style Guide

> **Version:** 0.5.3 (2026-10-13 — routine game-step pause pill in the header, containing-block test, D459; prior 0.5.2 was 2026-10-13 — modal sheet slides up from below, `.field-inset` autofill override, D455; prior 0.5.1 was 2026-10-13 — routine play header, `highlight-glow`/`section-ring-inset`, D454; prior 0.5.0 was 2026-10-12 — arbitrary-value ban, role type bundles, layout utilities, D451; prior 0.4.1 was 2026-10-10 — resume deck, D442; prior 0.4.0 was 2026-10-08 — game play: play surfaces, key press, play header, stacked seats, D432; prior 0.3.1 was login, D431)
>
> Dark-only, mobile-first UI conventions: sky accent, glass/surface tokens, primitive class contracts, typography, spacing, motion, accessibility.
>
> **Authority split:** this doc owns the *visual contract* — which semantic tokens and primitive classes exist, and the rules governing their use. `05-Astro-Components.md` owns *how* a component composes classes (frontmatter order, `cn()`, the class-placement decision table) — cross-referenced below, not repeated.
>
> **Runtime authority:** tokens and primitives are defined in `app/src/styles/global.css`. If this doc and CSS disagree after landing, `global.css` wins — update this doc to match.

---

# Purpose

Every screen draws from one fixed set of semantic tokens and primitive classes, defined once in `app/src/styles/global.css`. This doc is the reference for what exists and when to reach for it, so no component invents a one-off color, button, or card style.

Class *composition* (`cn()`, frontmatter `// Styles`, prop/`class` placement) lives in `05-Astro-Components.md`. Do not duplicate those rules here.

---

# Theme

- **Dark only.** `html { color-scheme: dark only; }`, forced even when the OS prefers light (`@media (prefers-color-scheme: light)` re-asserts dark). No theme toggle exists or is planned for v1.
- **Ambient backdrop.** `body::before` paints fixed radial gradients (soft top wash + sky `--accent-glow` corner bloom) over `--surface`. `body::after` adds a bottom vignette. Both layers are `pointer-events: none` and sit behind content (`z-index: -2` / `-1`).
- **Mobile-first shell.** Content column capped at `max-w-lg` (`AppLayout`, `GameLayout`, bottom nav). Full viewport height via `--screen-height` on `html` and on `body`, which is `fixed inset-x-0 top-0 transform-gpu overflow-hidden`: `100dvh` in a browser tab, so the menu stays above the browser's bar, and `100lvh` in the home screen app (2026-12-27) D0688; `body` also pads `env(safe-area-inset-top)` so content clears the iOS status bar in a standalone-launched web app (D174, 2026-07-29).
- **Tablet layout.** Every page has one, through the `tablet` prop of `AppLayout` (or `GameLayout`), which sets `data-tablet` on the body. `tablet:` then matches from 44rem wide and 37.5rem high, and `tablet-wide:` from 60rem wide in landscape, where the menu sits on the left edge at 75% of the page height, its tabs sharing that height evenly (2026-12-27). The prop names the layout a page starts from: `tablet` alone (Home, Games) adds nothing; `"text"` makes small text one step larger; `"wide"` does so too and lets `phone-wide:` match (Training, Stats, Profile); `"play"` has larger figures and lets `phone-wide:` match in landscape. `tablet:` is declared after `phone-wide:`, so it wins; check a `phone-wide:` change on those pages on a tablet too. Inside a sheet, and inside `data-tablet-own` on a play page, `phone-wide:` never matches there. Cards beside each other are equally high, and a page has no large empty area. Give every card a fixed cell, so none moves when data loads or a card is absent. Every sheet sits at the bottom, as high as its content; only a `GrowingCard` opens as a window in the middle (`card-window`) (2026-12-27) D0672 D0685.
- **Play page on a phone on its side.** `GameLayout` sets `data-phone-wide` on the body; `phone-wide:` matches there in landscape, from 35rem wide and under 37.5rem high. Scores take the left half, dart strip and input the right half; the header spans both, and the board keys stay one row under the board. A page without this layout passes `phoneWide={false}` (2026-12-26) D0673. Routine play and Quick Subtract follow it too (2026-12-26) D0675.
- **Menu page on a phone on its side.** A tab page opts in with `<AppLayout phoneWide>`, which sets the same `data-phone-wide`. The menu becomes a 3.75rem rail on the left edge, as high as the screen less 1rem above and below, its five tabs sharing that height, without a fixed size (2026-12-27); the page wrapper clears it with `phone-wide:px-beside-menu` and uses two equal columns 0.75rem apart. `phone-wide-narrow:` matches under 43.75rem wide (iPhone SE), for smaller figures. Loading blocks keep the loaded cells. On Home the career tiles span both columns, and an open game takes its own full-width row under them; without one that row is gone (2026-12-27) D0683. On Profile the password and bug report cards are full-width bars, text left and button right (2026-12-27) D0684. The five menu pages opt in (2026-12-26) D0678; so do setup, login, routine and schedule pages, in two panes that scroll by themselves instead of the page. On setup, the slide to start is always in the right column and the rules card starts open (2026-12-27) D0682.
- **Touch ergonomics.** `-webkit-tap-highlight-color: transparent` and `touch-action: manipulation` on `html`.
- **Brand reference.** Token values are reconciled two-way with the Design System artifact (`project/tokens.json`) via the `syncing-design-system` skill; a new value enters `global.css` as a token before any component uses it (D428, D499, D523).
- **Text is not selectable by default.** `body` sets `user-select: none` and `-webkit-touch-callout: none` in `@layer base`, so a long press never opens the iOS copy/share sheet or highlights a label. `input`, `textarea` and `[contenteditable]` stay selectable, and anything a player may want to copy (a code, an error message) opts in with the `select-text` utility — a utility outranks the base layer, so it needs no override. Per-element `select-none` is now redundant and should not be added (D388, 2026-10-02).

---

# Tokens

Use semantic tokens only. Never raw Tailwind palette utilities (`bg-sky-500`, `text-zinc-*`, `bg-teal-*`, etc.) in component markup or frontmatter — if a color is needed that isn't below, add a token to `:root` / `@theme` in `global.css` first.

Token values are rem, never px (16px base; `1px` → `0.0625rem`) — pinned for `:root` and `@theme inline` by `brand-tokens.test.ts`. `:root` also holds the design system's material, ring, spacing and type tokens (`--glass-bg`, `--raised-shadow`, `--focus-ring`, `--space-*`, `--type-*`, `--tracking-*`, `--dur-*`, …) and the colour aliases `--title-foreground`, `--body-foreground`, `--caption-foreground`, `--accent-text-foreground`; `@theme` adds `rounded-pill`, `-card`, `-tile`, `-inlay`, `-button` (D504). Px values in the tables below are the 16px-base equivalents.

| Role | Classes / tokens |
| ---- | ---------------- |
| Surfaces | `bg-surface`, `bg-surface-raised`, `bg-surface-overlay`, `glass` (cards; no shadow unless a floating card adds `shadow-card`), `glass-tinted`, `glass-raised`, `glass-tinted-raised`, `glass-button` (raised glass: buttons), `glass-button-lg` (raised glass with `--raised-shadow-lg` and the 8px `--glass-blur`: `Stepper`; 2026-11-05), `btn-press-ring` / `btn-press-glow` (sheet button press states; 2026-11-05), `glass-blue` (selected pill, avatar), `glass-info` (rules/info card), `inset-well` (tracks, fields), `inset-well-muted` (undo/delete keys, exit), `glass-sheet` (bottom sheets), `bg-scrim` (modal backdrop) (2026-10-08); `glass-overlay` (open replay card: raised wash over a dark blue tint, strong blur; 2026-12-08); `shadow-card` (floating card drop shadow, login, D431); play (D432, 2026-10-08): `glass-active-seat` (throwing seat card), `input-well` (input panels), `next-dart-ring` (next dart's bar), `target-key-ring` (doubles target key), `pip-on` (lit mark pip), `board-dim` (board while pressed), `shadow-magnifier`; `bg-skeleton` (white 12%, results value pulse bar, D437, 2026-10-09); `deck-top-card` (opaque gradient from `--deck-top-from` to `--deck-top-to`, each deck card; D442, 2026-10-10), `deck-tint` (the dimming layer over a deck card below the front, opacity from its depth; D463, 2026-10-16) |
| Text | `text-foreground`, `text-soft-foreground` (78%), `text-muted-foreground` (70%, captions/labels), `text-muted` (65%, body), `text-faint-foreground` (58%), `text-placeholder` (58%, empty fields only); `--on-accent` is dark text on accent fills (2026-11-05, D523 sync) |
| Borders | `border-border`, `border-border-strong` |
| Accent | `accent`, `accent-hover`, `accent-muted`, `accent-foreground`, `accent-glow` (sky); `accent-bright` (sky light: accent text on dark), `accent-foreground-muted`, `accent-deep` (gradient end), `accent-deep-blue` (chart bars, vignette), `bg-blue-glass` (2026-10-08) |
| States | `error` / `error-hover` / `error-muted` / `error-foreground` (coral); `error-glass-icon` / `error-glass-foreground` (coral glyph/text on `glass-destructive`, 2026-10-21); `error-strong` / `error-strong-hover` (solid fill under `error-foreground`, ≥ 4.5:1; `Button`/`IconBtn` error variant); `missed` / `missed-muted` alias error; `success` / `success-muted` |
| Radius | `rounded-sm` … `rounded-2xl`, `rounded-row`, `rounded-key`, `rounded-switch`, `rounded-board`, `rounded-sheet` per `@theme` |
| Type scale | `text-hero` 72 (tablet: `text-hero-lg` 84, `text-hero-md` 76 in landscape), `text-title` 26 (screen title; tablet: `text-title-lg` 28), `text-value` 30, `text-stepper` 32 (`Stepper` value; 2026-11-05), `text-overline` 11 (mono caps, `SaveStatus`; 2026-11-05), `text-stat-label` 10 (`StatTile` label; 2026-11-05), `text-tile` 20, `text-card-title` 13 (tablet: `text-card-title-lg` 17), `text-control` 15 (buttons, fields, control text), `text-eyebrow-sm` 9 / `text-eyebrow` 10 / `text-eyebrow-lg` 12 (mono caps); `text-body-sm` 13, `text-caption` 11, `text-micro` 10; numerals `text-key` 26, `text-key-label` 22, `text-stat` 17, `text-summary` 40 / `text-summary-lg` 52, `text-numeral-1…6` (cqw clamps); body `text-sm`, caption `text-xs` (D451) |
| Hit target | `size-hit` (44px) minimum for any tap target |
| Fonts | `font-sans` (Montserrat), `font-display` (Michroma), `font-mono` (JetBrains Mono) |
| Motion | `--ease-out`; keep UI ≤ ~300ms; transform/opacity only; `animate-skpulse` (1.4s loading pulse, `SaveStatus`; 2026-11-05) |
| Chart marks | `--chart-<name>` for the nine `CardWrapper` color names (`sky, violet, rose, teal, emerald, amber, orange, fuchsia, blue`) and `--chart-grid`; read by `lib/ui/chart-theme.ts`, never used as utility classes (2026-09-30, D374) |

Radius scale (from `@theme`):

| Token | Size | Typical use |
| ----- | ---- | ----------- |
| `rounded-sm` | 6px | Nav pills / compact chips |
| `rounded-md` | 8px | Buttons, inputs, tabs track |
| `rounded-lg` | 12px | Compact panels |
| `rounded-xl` | 16px | Nav shell |
| `rounded-2xl` | 20px | Cards |
| `rounded-row` | 14px | Select option rows |
| `rounded-key` | 22px | Keypad / tap-input keys |
| `rounded-switch` | 26px | Vertical switch track |
| `rounded-board` | 28px | Board container |
| `rounded-sheet` | 32px | Bottom sheets and every modal (`glass-sheet`) |
| `rounded-full` | pill | Pills, nav, sliders, icon buttons |

Accent is Tailwind sky (`sky-400` / `sky-500` / `sky-600` mapped into `--accent*` OKLCH values). Selection uses `accent-muted` background.

---

# Charts

Chart.js line/bar/doughnut charts via `components/ui/Chart.astro` and `modules/ui/chart.module.ts` (2026-09-30, D374).

- Containers are `glass` (`Chart.astro`); the canvas is plain — no fill or blur behind the marks.
- One glass level: pass `flat` when the chart sits inside an existing glass card (see Surfaces & nesting).
- A series color is a `CardWrapper` color name; it resolves to `--chart-<name>`. Never a raw palette class or CSS color.
- A doughnut's slices take `sliceColors` (same names, same rules) from its one series (2026-10-03, D401).
- Default order: `sky, orange, emerald, violet, rose, amber`; never cycled, and a repeated or missing color is a `RangeError`.
- `teal`, `fuchsia` and `blue` are explicit-only: they are near-twins of `emerald`, `rose` and `sky` under CVD.
- A small card's bar chart uses `compact: true`: one series in `--accent` (0.35 alpha unless `highlighted`), no value axis, each value written in its bar in `--font-mono`, and an optional dashed `referenceLine` in `--chart-amber` D0666.
- The tokens are validated with the dataviz validator against `--surface`; re-run it when a value changes.

---

# Primitives

Implement a reusable class contract once in `global.css` (`@utility` / `@layer components`) and reuse it everywhere. Prefer shared Astro wrappers (`Button.astro`, `Input.astro`, `Modal.astro`, …) that already apply these classes via `cn()`. A `@utility` reads `var(--token)` wherever a `:root` token holds its value, and writes any other length in rem; `brand-tokens.test.ts` checks both (#1134, 2026-12-25). Component classes follow the same rule: `global.css` holds no px length at all (#1644, 2026-12-25).

| Class / contract | Role |
| ---------------- | ---- |
| `.btn` + `btn-primary` / `btn-secondary` / `btn-ghost` / `btn-error` | All buttons (`Button.astro` variants) |
| `.input` / `.input-error` | Text fields; error border + focus ring |
| `.control` | Checkbox / radio appearance — apply directly to a raw `<input type="checkbox">`/`<input type="radio">`; no dedicated wrapper component exists yet |
| `.tab` | Segmented tab buttons inside a glass track (`Tabs.astro`) |
| `.alert` / `.alert-error` / `.alert-success` | Inline status banners (`Alert.astro`) |
| `.nav-pill` | Compact nav / filter chips (`NavPill.astro`) |
| `.gradient-card` | Elevated solid card with soft top light |
| `.link-card` | Community / outbound link cards |
| `.card-wrapper` | Tintable tool/extension cards (`--card-tint`, default accent); translucent, so blurs its backdrop like `.glass` (2026-10-02) |
| `@utility glass` / `glass-tinted` / `glass-raised` / `glass-tinted-raised` | Frosted panels — top-lit radial wash (white, or black when `-tinted`), `border-y`, blur; `-raised` adds `shadow-md` + stronger blur (2026-10-06); `glass-blue` / `glass-info` / `inset-well` / `inset-well-muted` / `glass-sheet` (2026-10-08, D428) |
| `@utility glass-destructive` | Coral-tinted frosted surface for destructive actions (`IconBtn` `destructive`, `Button` `sheet-destructive`); glyph/text `error-glass-icon` / `error-glass-foreground` (D477, 2026-10-21) |
| `@utility chip` | Mono micro pill (`bg-white/7`, `text-chip-foreground`) for minutes and tags (`RoutineRow`, `RoutineStepList`) (2026-10-21) |
| `@utility setting-badge` | Mono accent chip after a `SettingLabel` (e.g. `ANALYTICS`) (design Game Setup, D430, 2026-10-08) |
| `@utility slider-fill` / `slider-thumb` / `slider-bubble` | `RangeSlider` accent fill, white capsule thumb with accent ring, blue-glass value bubble (design 6a, D430, 2026-10-08) |
| `@utility slide-thumb` / `slide-fill` | `SlideToStart` accent orb thumb and the trail behind it (design 4d, D430, 2026-10-08) |
| `@utility start-bar-fade` | Bottom fade behind the fixed start bar so content scrolls under it (design 4d, D430, 2026-10-08) |
| `.field-inset` / `.field-inset-error` / `.field-inset-focus` | Inset text field with accent focus ring; `-error` draws the same ring (line, glow, size) in coral D0677, and focus still wins (login, D431, 2026-10-08); `-focus` draws the focus ring on a box that is not the input itself (`CodeField`, 2026-12-26); `:-webkit-autofill` keeps foreground text and the inset well instead of the browser fill (D455, 2026-10-13) |
| `@utility glass-active-seat` / `input-well` / `key-press` / `next-dart-ring` / `target-key-ring` / `pip-on` / `board-dim` | Play screens: accent-tinted seat card (tint and glow only, over the card's own `glass`, 2026-12-11); glass input panel well; accent inset ring on a pressed key; next-dart and doubles-target rings (each carries its own well background — never stack on `inset-well`); lit mark pip; dimmed board while pressing (design Game Play, D432, 2026-10-08) |
| `@utility highlight-glow` / `section-ring-inset` | Warm-Up spotlight board: accent `drop-shadow` on the highlight outline; the inset (4.1667% = 220/240) that seats a board inside `SectionRing`; both registered in `merge-tokens.ts` (D454, 2026-10-13) |
| `@utility border-medium` / `pt-safe` / `pb-safe` / `bottom-nav` / `bottom-above-nav` / `pb-nav` / `input-number-plain`; `grid-cols-mirror` / `grid-cols-scoreboard` | 1.5px border; safe-area sheet padding; bottom-nav offset and clearance (`--nav-bottom`, `--nav-clearance`); bare number input; mirrored and scoreboard grids (D451, 2026-10-12) |
| `@utility pt-tablet` / `pb-tablet`; `grid-home` / `grid-home-wide`; `square-frame` with `w-square-fit` | Tablet page padding including the safe area; the tablet home grids; the largest square that fits a box (2026-12-26) D0672 |
| `@utility tablet-type`; `seat-band`; `card-pair`; `row-pairs`; `card-window` with `window-replay`, `window-aim`, `window-doubles` | Type sizes per tablet layout; the seat cards' share of a portrait tablet; a two-column list as two cards, each ending at its last row from the `--count` the page binds (2026-12-30); rows in pairs; the window a stats card opens into (2026-12-27) D0685 |
| `grid-rows-stats-x01` | `tablet:` only: the 501 figures keep their own height and the card under them takes the rest beside the heatmap (2026-12-30) |
| `@utility loading-block`; `grid-rows-fill` | A pulsing `--skeleton` block over one text, for a value that loads on its own; `play-loading` uses it for a whole page. A grid whose first row takes the room and whose second fits its content (2026-12-26) D0675 |
| `@utility play-loading` | On `GameLayout`'s wrapper while a game loads: covers every text, list cell and mark row in `main` and the header's subtitle with a `--skeleton` block of its own size, and dims the keys and the board. A text must be the only content of its element, apart from an icon, or it stays readable (2026-12-26) D0674 |
| `@utility px-beside-menu`, `left-safe`, `w-phone-rail`; `grid-home-phone`; `row-rule`; `grid-cols-setting` / `grid-cols-tile` | `phone-wide:` only: a tab page's side room beside the left menu, the menu's place and width; Home's cells; the line above a row in a two-column list; label and field, label and value (2026-12-26) D0678 |
| `@utility phone-panes`; `phone-title-row`; `builder-panes` / `builder-panes-titled` with `builder-fields`; `replay-panes` with `replay-figures`; `analysis-panes`; `report-panes`; `setting-fields`; `w-bull-board` | `phone-wide:` only, each the grid of one kind of screen: setup, routine and schedule list; schedule editor and its sheet, a top row over two panes; routine builder as page and as sheet; opened replay and its figures per seat; opened aim or Doubles card; bug report; smaller toggle labels in half the width of a small phone; the bull-off board with even room around it (2026-12-27) D0682 |
| `@utility picked` | The chosen row of a list: accent wash and ring (2026-12-27) |
| `@utility catalog-columns`, with `.catalog-column` | A `.catalog-rows` list in columns, each column its own card (two; three on a tablet from 70.5rem wide), a thrown dart cut off at its card D0679. Every row is equally high: at least `--row-room`, set per column width to fit the tallest game. A column's card ends at its last row, from the `--count` of shown rows the page binds (2026-12-27) D0680 |
| `@utility px-safe` / `pb-home-bar`; `sheet-split` with `sheet-split-body`; `grid-cols-scoreboard-wide` / `-rows` / `-marks`; `marks-fit` with `marks-fit-row`, `-label`, `-pip` | `phone-wide:` only: side and bottom room for the camera and home bar; a two-column sheet with its right-hand body; the seat card's columns, with stat tiles, a table or mark rows; mark rows that fill the height of the card, sized by `--rows` and `--opponent-dots` (2026-12-26) D0673 |
| `marks-beside-pip`; `marks-tiles` (`-1v1`) with `marks-tile`, `-label`, `-pip`; `marks-numerals`; `grid-rows-score` | Mark rows on a tablet: larger dots next to the label; in landscape (`tablet-wide:`) tiles in two columns below the score, `--tile-rows` high, with label and dots scaled to the tile and the score capped (2026-12-30) [pending:marks-games-tiles-on-a-tablet] |
| `@utility deck-card` / `deck-depth-0`–`2` / `deck-rest` / `deck-entering` / `deck-leaving` / `deck-exiting` / `deck-parked` / `deck-staged`; `seat-panel` / `seat-layer-in` / `seat-layer-out` / `seat-glow`; `coin-*`, `bull-crop-board`, `bull-ring`, `bull-ring-late`, `starter-win`, `starter-winner`; `animate-reticle-aim` / `animate-dart-fly` / `animate-dart-stick` / `animate-dart-ripple` | Match motion from `Animations.dc.html`: resume-deck slot moves, turn-switch layers, coin toss and bull-off, Dartbot dart flight; every one has a reduced-motion path (D463, 2026-10-16) |

**Dialogs** are component contracts, not CSS class primitives. Every dialog renders through `Modal.astro` — a bottom `glass-sheet` over `bg-scrim` with a grabber, a centred `font-display` title and an optional mono overline; actions go in `SheetActions` with `sheet-muted` on the left and `sheet-raised` on the right. `fixed inset-0` and `role="dialog"` are legal only in `app/src/components/ui/Modal.astro` (`scripts/check-style-tokens.sh`, D429). The one exception is the paused rest screen `CountdownResumePrompt.astro`: it may use `fixed inset-0` because it is not a dialog, and it never carries `role="dialog"` (D526).

**Paused rest screen** (D526, 2026-11-05). A paused countdown covers the title bar and the score with `bg-surface`. A 7rem glass play symbol sits at the viewport centre: the `play.svg` path filled by a radial gradient from `--play-glass-fill-top` to `--play-glass-fill-bottom`, stroked 0.5 units from `--play-glass-edge-top` through `--play-glass-edge-mid` to `--play-glass-edge-bottom`, with `--play-glass-shadow` below. It has no circle and no blue. A `glass` tip card with a mono `TIP` eyebrow sits centred between the page top and the button top. The tip changes after 4 s plus 60 ms per character, clamped to 6.5–13.5 s: the card slides out to the left like a deck card and the next tip slides in from the right (D533, 2026-11-07); reduced motion swaps it at once. Mid-game sheets (exit, finish confirms, continue-session) carry an `InlayRow` context row from `$store.game.contextRow()`; a part with no data is dropped with its dot, never placeheld (D440, 2026-10-10).

Press feedback is built into `.btn:active:not(:disabled)` (`transform: scale(0.98)`) — do not add a second press animation elsewhere. Keys (`InputButton`) are the exception: `key-press` draws an accent inset ring on `:active` (120ms box-shadow) instead of the scale (D432, 2026-10-08).

---

# Typography

| Context | Rules |
| ------- | ----- |
| Headings (`h1`–`h4`) | `font-display` (Michroma), `font-normal`, wide tracking — set in `@layer base` |
| Eyebrow / section tag (`h5`) | `font-mono font-semibold uppercase tracking-widest text-muted` |
| Body / description / buttons | `font-sans` (Montserrat) — never `font-mono` on body or buttons |
| Large numeric displays (scores, targets) | `font-display` (Michroma) `tabular-nums text-shadow-glow`; size, line-height and −0.02em tracking from a `text-numeral-*` token picked by `bigValueSize` on the solo card and `seatValueSize` on the active seat card, both a cqw clamp token per length (D451) capped at the design size (solo: ≤2 → 45cqw cap 84px, 3 → 30cqw cap 64px, 4–5 → 18cqw cap 46px; seat: ≤3 → 30cqw cap 64px, 4–5 → 18cqw cap 46px; both from 6+: 6 → 15cqw, 7–8 → 11cqw, 9+ → 10cqw, cap 46px) (D432, 2026-10-08, replaces D262's `fluid`) |
| Case | No `uppercase` on body, description, or button text. Scope `uppercase` to the specific title/eyebrow element only — never a parent wrapping a modal or body region |
| Weight | `font-normal`, `font-medium`, `font-semibold`, `font-bold`. Display (Michroma) 400 only; Montserrat 400/500/600/700; JetBrains Mono 500/600. Buttons use `font-semibold` (D428) |
| Screen / card titles | Screen title `font-display text-title`, rendered by `ScreenHeader` on every bottom-nav screen (2026-12-24); card title `font-display text-card-title` — never bold Montserrat |
| Eyebrows | `font-mono font-semibold uppercase text-eyebrow` (or `-sm`, `-lg`); tracking is in the token; no `text-[Npx]` + `tracking-[…]` literals for these labels (D450, 2026-10-11) |

When a parent uses `font-mono` or `uppercase`, reset children that should not inherit it (`font-sans`, `normal-case`).

---

# Spacing & layout

| Pattern | Value |
| ------- | ----- |
| Page / section padding | `p-3` or `px-4 py-5` |
| Between sections | `gap-3` / `mb-6` |
| Tight control / button groups | `gap-2` |
| Tap targets | Prefer comfortable padding (`px-4 py-2.5` on `.btn`); icon-only uses equal padding (`p-2.5`) |
| Shell width | `max-w-lg` on layout content columns and bottom nav |

Prefer `flex flex-1` over fixed fractions (`h-1/2`) when siblings share vertical space.

Never set `height` (`h-full`, `h-2/5`) on an element that also has `flex-1`. `flex-1` sets `flex-basis: 0%`, which supplies the flex item's main size, so its own `height` is never consulted in a column flex container — the declaration is inert, not a fallback. Size such an item with `min-h-*` / `max-h-*`, which do still clamp it (D326).

**Play-screen scoreboard band.** The region at the top of a play screen is `min-h-2/5 max-h-2/5` — 40% of the play area, the same whether one seat or two is showing. It is owned by the two shells, not by call sites: `SinglePlayerDisplay.astro` and `SplitScoreboard.astro` both apply it. `SplitScoreboard` stacks the seats inside it — the throwing seat's `glass-active-seat` card on top, the waiting seat's 64px row under it. A play screen passes no height class of its own (D327, D432, 2026-10-08).

**Play header.** `GameLayout` renders a 56px `glass` pill (6px padding, `gap-2`): a 44px `inset-well-muted` exit, the `font-display` 14px title with an optional mono `text-eyebrow` subtitle, and the `header-end` slot in a 44px box. The play column below is padded `6px 16px 30px` with `gap-2`. A play page mounts its `x-data` on `<GameLayout>` so header expressions resolve in the play scope (D432, 2026-10-08). The routine play header (`/training/routines/play`) fills the same pill: the step's Title Case title over `STEP n OF m`, and a `HeaderClockPill` in `header-end` — a 44px `inset-well` mono readout with no control (step countdown, Warm-Up elapsed, absent on game steps); on a countdown game step the slot holds the game's `CountdownPauseControl` instead, as on the standalone page (D459, 2026-10-13). Behind the ready gate and after the last step the routine's name stands in, with `COMPLETE` once finished (D454, 2026-10-13).

---

# Buttons

- Primary action: `btn btn-primary` (white fill + soft glow via `Button.astro` `variant="primary"`)
- Secondary: `btn btn-secondary`. Keypad keys are `InputButton.astro` (`inset-well`, `key-press`), not `btn` (D432)
- Text-only / cancel: `btn btn-ghost` (no border)
- Destructive: `btn btn-error`
- Always set `type="button"` unless the button submits a form — `Button.astro` defaults `type` to `"button"`
- Icon-only buttons need `aria-label`; icons typically `size-6 text-muted-foreground`
- **Undo is always the icon, never a text label.** Every undo control renders `UndoIcon` with an `aria-label` saying what it undoes (`Undo last visit`, `Undo dart`) — `ScoreInput.astro`, `BoardInputPanel.astro`, `SinglesRecreationalInput.astro`, `DoublesPathRecreationalInput.astro`. A game whose play screen wants undo reaches for the input component that already carries it rather than adding a titled `Button` beside it; a bare `title="Undo"` button is the drift this rule exists to catch.
- Disabled: `.btn:disabled` applies `opacity-40` + `cursor-not-allowed`
- Never `rounded-full` on a primary button — `.btn`'s `rounded-md` is the ceiling

**ConfirmDialog action row:** cancel `sheet-muted` left, confirm `sheet-raised` right, via `SheetActions` (`ConfirmDialog.astro`). There is no `confirmVariant`.

---

# Surfaces & nesting

| Need | Reach for |
| ---- | --------- |
| Page chrome / body | `bg-surface` (default on `body`) |
| Raised panel | `bg-surface-raised` and/or `glass` |
| Nested well / inset | `bg-surface-overlay` |
| Darker frosted panel | `glass-tinted` |
| Floating frosted panel (nav, overlays) | `glass-raised` / `glass-tinted-raised` |
| Marketing / tinted card | `.gradient-card`, `.link-card`, or `.card-wrapper` |
| Recessed track / field / key / sheet tile | `inset-well` (`inset-well-muted` for secondary keys and the sheet secondary action) |
| Selected pill / avatar | `glass-blue` |
| Modal (bottom sheet) | `glass-sheet` over `bg-scrim` — `Modal.astro` |
| Info / rules card | `glass-info` |

One intentional surface level per visual block. Do not stack competing glass/raised treatments without a clear hierarchy (e.g. modal over page glass, not glass-in-glass).

---

# Motion

| Do | Don't |
| -- | ----- |
| Animate `transform` / `opacity` only | `transition: all` |
| `ease-out` via `--ease-out` for UI motion | `ease-in` on UI |
| Keep UI motion at or under ~300ms (`duration-150` is the common default) | Long decorative delays on frequent actions |
| Rely on `.btn:active`'s press scale, or `key-press` on keys | A second press animation on high-frequency input (e.g. a numeric keypad) |
| Gate hover behind `@media (hover: hover) and (pointer: fine)` (see `.btn-*`, `.nav-pill`, `.tab`, `.link-card`, `.card-wrapper` in `global.css`) | Hover-only critical feedback on a touch target |
| Respect `prefers-reduced-motion` where the CSS already scopes it | Ignore reduced-motion preference |
| Deck slot transitions `deck-leaving` (440ms out), `deck-rest` (460ms rise, +60ms), `deck-entering` / `deck-exiting` (500ms return), `deck-parked` / `deck-staged` (no transition), each falling back to a 150ms opacity fade under reduced motion (D463, 2026-10-16; was the D442 `animate-deck-*` keyframes) | Sliding the deck card under reduced motion |
| `board-dim` may transition `filter` (150ms) — the one non-transform/opacity transition, scoped to the board while a press is live (D432, 2026-10-08) | Transitioning `filter` elsewhere |

**Modals:** `motion-safe:animate-sheet-in` — 300ms slide up from fully below the viewport edge on `--ease-out`; no slide under reduced motion (D455, 2026-10-13). A tablet uses the same slide D0685. If scaling on enter, start from `scale-95` plus opacity — never `scale(0)`.


---

# Interactivity

Mechanics (Alpine factory, stores, `$persist`) are owned by `03-Alpine-Patterns.md` — this section states UI-specific rules only:

- Put UI state on the smallest owner that needs it; keep interactive children inside that owner.
- **`x-show` + `x-cloak`:** every `x-show` element must also have `x-cloak` (`[x-cloak] { display: none !important; }` is already global).
- Dialogs: Escape closes and backdrop click dismisses when `dismissible` — see `Modal.astro` / `ConfirmDialog.astro`.
- Prefer declarative Alpine v3 shorthand bindings (`:class`, `:disabled`, `@click`) over imperative DOM manipulation — full rules in `03-Alpine-Patterns.md` / `05-Astro-Components.md`. Use `x-on:` / `x-bind:` only where Astro `{}` linter escape requires it (D100).

## Pointer-tracked surfaces

Any element that tracks a drag (`@pointermove`) must carry **`touch-none`**. Without it the browser claims the gesture as a scroll or pinch and stops delivering `pointermove` mid-drag, so the gesture dies halfway with no error. `DartBoard.astro` sets it on its own wrapper; `BoardInputPanel.astro` sets it again on the pointer surface, since that is the element the handlers are bound to.

An overlay that follows the pointer is positioned **`fixed`**, not `absolute`: the anchor is `clientX`/`clientY`, and the placement maths clamps against the visual viewport, so both halves must be read in the same coordinate space. Under `absolute` the overlay is displaced by however far the nearest positioned ancestor sits from the viewport origin.

**Magnifier placement rules** (`modules/game/board-input.module.ts`, `magnifierPlacement`):

- above the pointer by default — a fingertip covers what is directly beneath it — dropping below only when there is no room above;
- to the side away from the throwing hand (`handedness`), flipping to the opposite side when that overflows;
- then each axis clamped independently so the box stays in the viewport. When the viewport is smaller than the magnifier itself the clamp pins the box to the near edge rather than letting it hang outside.

**No `filter`, `backdrop-filter` or `transform` ancestor above a `fixed` overlay.** Such an ancestor becomes the overlay's containing block, so `fixed` stops meaning viewport-relative and the magnifier and press ring drift off the finger. `BoardInputPanel`'s root therefore carries no surface: its glass is an `aria-hidden` absolute background layer, a sibling of the content (D432, 2026-10-08). `tests/components/layout/games/board-input-panel-containing-block.test.ts` pins it: it walks every ancestor of the ring and magnifier — inside the panel, every component and page that mounts it, and each wrapping layout's `<slot>` — and fails on any class that sets `filter`, `backdrop-filter` or `transform`, `global.css` surfaces such as `glass` included (D459, 2026-10-13).

An overlay that only duplicates information already announced elsewhere is `aria-hidden` on its outermost element, so a screen reader hears the live read once, not twice.

A template bound to a pointer-tracked controller must read a **plain reactive mirror**, never the controller. A pure controller that publishes closure state through getters is invisible to Alpine's dependency tracking, so bindings render once at press and then freeze — with no error and every unit test still green. `boardInputData()`'s `board` field is the pattern: re-copied after every controller call, and the only thing views bind to (D202).

**`x-for` cannot live inside `<svg>`.** The HTML parser puts a `<template>` written among SVG children into the SVG namespace, where it has no `.content` for Alpine to clone. Repeat markup over an SVG as an absolutely positioned HTML overlay instead, sized in percent of the same box the SVG's `viewBox` declares, so it scales with the drawing. `DartBoard.astro`'s slot exists for exactly this.

**Alpine `:style` binding form is load-bearing, not taste.** The string form calls `setAttribute("style", …)` and replaces the *whole* attribute, wiping any static declaration on the same element — including CSS custom properties a child depends on. The object form (`:style="{ width: … }"`) writes through `style.setProperty` and merges. A static `style` attribute and a string-form `:style` on one element are mutually exclusive; when both are needed, the dynamic half must be the object form (D199).

---

# Accessibility

- Icon-only controls always get `aria-label`.
- Dialogs: `role="dialog"`, `aria-modal="true"`, labelled and described (`Modal.astro` wires `aria-labelledby` / `aria-describedby`).
- Prefer semantic HTML (`button`, `a`, headings) over `div` + handlers.
- No hover-only critical affordances on a touch target — anything essential must also work on tap/focus.
- Focus-visible rings on `.control` use accent outline (`outline: 2px solid var(--accent)`).
- A pointer-only capture surface is never the sole path to an action. In a `VISUAL_BOARD` session the board replaces the keypad (`BoardInputPanel.astro`, D201, which supersedes D199); the lost keyboard-only path is an accepted accessibility cost recorded there.
- Decorative or duplicating SVG gets `aria-hidden`; an SVG carrying meaning gets `role="img"` and an `aria-label` that says what it depicts (`DartBoard.astro`).

---

# Tailwind v4 class syntax

This repo uses Tailwind CSS v4 utility forms. Agents must not emit v3-era variants, and must never reach for the important modifier at all.

| Do | Don't |
| -- | ----- |
| Compose overrides via `cn()`'s merge ordering (`classNameProp` merges last) | Important modifier, prefix or suffix: `!max-w-none`, `max-w-none!` |
| Extend a primitive's own variant/prop surface when its defaults genuinely conflict (e.g. `Button.astro`'s `dashed` variant) | Layering `!`-forced overrides on top of a primitive |
| Negative inside arbitrary: `left-[-45%]`, `bottom-[-25%]` | Leading-dash arbitrary: `-left-[45%]`, `-bottom-[25%]` |

Scale negatives without arbitrary brackets stay fine (`-mt-4`, `-rotate-45`, `-translate-x-1/2`). Mechanically enforced by `scripts/check-style-tokens.sh` (D226, supersedes D175's suffix-form endorsement).

**Container queries.** For an element that must size itself off its own container's width rather than a breakpoint — e.g. a big number whose content length varies and must never wrap — add `@container` to the sizing ancestor and give the descendant a `--text-*` token whose size is a `cq*` clamp (`text-numeral-1…6`); a new clamp enters `global.css` as a token first (D451). A fixed `text-*` step reacts to viewport breakpoints, not to how much text needs to fit; `cqw` scales continuously with the container's own inline size instead. Play-screen big values pick a `cqw` clamp by length (`bigValueSize`, `seatValueSize`, D432, 2026-10-08), with `@container` on the `SinglePlayerDisplay` left column and the `SplitScoreboardHalf` active card; every step is capped at its design size, so a narrow column shrinks any length instead of overflowing.

**Arbitrary values.** No `prop-[…]`, `/[…]`, `[prop:value]`, `[&…]` or v4 variable shorthand (`prop-(--x)`, `/(--x)`) in markup, `.ts` class strings or `@apply`. Fix in order:
1. Stock v4 class: spacing takes any 0.25 step (`h-4.5`, `gap-0.75`); `h-lh`, `scale-106`, `flex-2`, `group-has-focus:`.
2. Existing `@theme` token: `text-*`, `rounded-*`, `grid-cols-*`.
3. New token in `global.css` first (D428).
4. `@utility` for a repeated composite.
5. Last resort: an `ARBITRARY_ALLOW` row (`path|match` plus a reason) in `scripts/check-style-tokens.sh`.

The gate fails on any unlisted hit and on any row that matches nothing (D451, 2026-10-12).

---

# Anti-patterns

| Avoid | Prefer |
| ----- | ------ |
| Legacy backgrounds `bg-bg`, `bg-bg-subtle`, `bg-bg-muted`, `bg-bg-emphasis` | `bg-surface`, `bg-surface-raised`, `bg-surface-overlay` |
| Legacy text `text-fg`, `text-fg-muted`, `text-fg-subtle`, `text-fg-faint` | `text-foreground`, `text-muted-foreground`, `text-muted` |
| Old CSS primitives `.surface`, `.surface-elevated`, `.nav-item` / `.nav-item-active`, `.badge` / `.badge-accent` / `.badge-muted` (as formerly documented) | `glass` / raised/overlay tokens; `NavPill` / `.nav-pill`; `Badge.astro` with semantic tokens |
| Raw palette colors (`sky-*`, `teal-*`, `zinc-*` as paint) | Semantic tokens (`accent*`, `surface*`, `foreground`, `muted*`) |
| `font-mono` on body or buttons | `font-sans` |
| A parent `uppercase` wrapping a modal or body region | `uppercase` scoped to the title/eyebrow only |
| Nested competing glass/raised stacks | One surface level + overlay well when needed |
| Ad-hoc button CSS | `.btn` + a variant class / `Button.astro` |
| A second press/tap animation on top of `.btn:active` | Instant state update + the shared press scale |
| Astro `class:list` or manual `[...].filter(Boolean).join(" ")` for build-time classes | `cn()` (`05-Astro-Components.md`; gated by `scripts/check-astro-class-composition.sh`) |
| Important modifier, either form: `!utility` or `utility!` | Compose through `cn()`'s merge ordering, or extend the primitive's variant/prop surface |
| Leading-dash arbitrary `-prop-[…]` | `prop-[-…]` (minus inside brackets) |
| Arbitrary values `h-[18px]`, `text-[13px]/[normal]`, `tracking-[0.06em]` | Stock step, `@theme` token or `@utility`; allowlist row only as last resort (D451) |

---

# Related Documents

| Document | Purpose |
| -------- | ------- |
| `00-Overview.md` | Client integration, state ownership, handbook index |
| `03-Alpine-Patterns.md` | Alpine factory, stores, `$persist` — interactivity mechanics |
| `04-Modules-And-OOP.md` | Portable UI kit (timer, toast, modal, chart) |
| `05-Astro-Components.md` | `.astro` authoring: frontmatter order, `cn()`, class-placement decision table |
| `10-Frontend-Agent-Guide.md` | Condensed agent rules |
| `app/src/styles/global.css` | Runtime token + primitive definitions |
