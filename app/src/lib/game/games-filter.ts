import {
  DIFFICULTY_GROUP,
  levelChips,
  quoted,
  skillGroup,
  tagChips,
} from "@lib/catalog/filter";
import type {
  FilterChip,
  FilterSheetGroup,
  GameCardFacts,
  GamesFilter,
  GamesOrder,
  OpponentKey,
  PlayerCount,
} from "@lib/types";

/** The player counts the filter sheet offers. */
const PLAYER_COUNTS: readonly PlayerCount[] = [1, 2, 3, 4];

/** The opponents the filter sheet offers, with their labels. */
const FILTER_OPPONENTS: readonly { key: OpponentKey; name: string }[] = [
  { key: "GUEST", name: "Guest" },
  { key: "DARTBOT", name: "DartBot" },
];

/** The skills the filter sheet offers: catalog `SKILL` tag keys with their names. */
const FILTER_SKILLS: readonly { key: string; name: string }[] = [
  { key: "SCORING", name: "Scoring" },
  { key: "DOUBLES", name: "Doubles" },
  { key: "CHECKOUT", name: "Checkout" },
  { key: "ACCURACY", name: "Accuracy" },
  { key: "BULL", name: "Bull" },
  { key: "CONTROL", name: "Control" },
];

/** The orders the filter sheet offers, with their labels. */
const FILTER_ORDERS: readonly { key: GamesOrder; name: string }[] = [
  { key: "SUGGESTED", name: "Suggested" },
  { key: "A_Z", name: "A–Z" },
  { key: "EASIEST", name: "Easiest" },
];

/** A filter that keeps every card, in suggested order. */
export function emptyFilter(): GamesFilter {
  return {
    players: null,
    opponents: [],
    levels: [],
    skills: [],
    order: "SUGGESTED",
  };
}

/** A deep copy, so the sheet's draft never aliases the applied filter. */
export function copyFilter(filter: GamesFilter): GamesFilter {
  return {
    players: filter.players,
    opponents: [...filter.opponents],
    levels: [...filter.levels],
    skills: [...filter.skills],
    order: filter.order,
  };
}

function seatsOpponent(facts: GameCardFacts, opponent: OpponentKey): boolean {
  return opponent === "DARTBOT" ? facts.range.dartbot : facts.range.max >= 2;
}

/**
 * Whether a card passes the filter. Players: the card seats exactly that many.
 * Opponents: the card seats every chosen one. Difficulty and skill: any chosen
 * value; a card whose tags have not loaded matches neither.
 */
export function matchesFilter(
  facts: GameCardFacts,
  filter: GamesFilter,
): boolean {
  const { players, opponents, levels, skills } = filter;
  if (
    players !== null &&
    (players < facts.range.min || players > facts.range.max)
  ) {
    return false;
  }
  if (!opponents.every((opponent) => seatsOpponent(facts, opponent))) {
    return false;
  }
  if (
    levels.length > 0 &&
    (facts.level === null || !levels.includes(facts.level))
  ) {
    return false;
  }
  return (
    skills.length === 0 || skills.some((skill) => facts.skills.includes(skill))
  );
}

/** How many facet values are set; the order is not a filter and never counts. */
export function activeFilterCount(filter: GamesFilter): number {
  return (
    (filter.players === null ? 0 : 1) +
    filter.opponents.length +
    filter.levels.length +
    filter.skills.length
  );
}

/** The applied-filter chips, one per set facet value, in sheet order. */
export function filterChips(filter: GamesFilter): FilterChip[] {
  const players: FilterChip[] =
    filter.players === null
      ? []
      : [
          {
            key: "players",
            label:
              filter.players === 1 ? "1 player" : `${filter.players} players`,
          },
        ];
  return [
    ...players,
    ...FILTER_OPPONENTS.filter((o) => filter.opponents.includes(o.key)).map(
      (o) => ({ key: `opponent:${o.key}`, label: o.name }),
    ),
    ...levelChips(filter.levels),
    ...tagChips("skill", FILTER_SKILLS, filter.skills),
  ];
}

/** The filter without the facet value a chip names. */
export function withoutChip(filter: GamesFilter, key: string): GamesFilter {
  const next = copyFilter(filter);
  const [facet, value] = key.split(":");
  if (facet === "players") next.players = null;
  if (facet === "opponent") {
    next.opponents = next.opponents.filter((opponent) => opponent !== value);
  }
  if (facet === "level") {
    next.levels = next.levels.filter((level) => String(level) !== value);
  }
  if (facet === "skill") {
    next.skills = next.skills.filter((skill) => skill !== value);
  }
  return next;
}

/**
 * Each card's position in a flat order, keyed by `keyOf`. `A_Z` sorts by
 * title; `EASIEST` by difficulty, then title, untagged cards last; `SUGGESTED`
 * keeps the input order.
 */
export function orderRanks<T>(
  cards: readonly T[],
  order: GamesOrder,
  factsOf: (card: T) => GameCardFacts,
  keyOf: (card: T) => string,
): Map<string, number> {
  const byTitle = (a: T, b: T) =>
    factsOf(a).title.localeCompare(factsOf(b).title);
  const byLevel = (a: T, b: T) =>
    (factsOf(a).level ?? 5) - (factsOf(b).level ?? 5) || byTitle(a, b);
  const sorted =
    order === "A_Z"
      ? [...cards].sort(byTitle)
      : order === "EASIEST"
        ? [...cards].sort(byLevel)
        : [...cards];
  return new Map(sorted.map((card, index) => [keyOf(card), index]));
}

/** The filter sheet's facets, in sheet order, bound to `gamesIndex()`'s draft setters. */
export const FILTER_SHEET_GROUPS: readonly FilterSheetGroup[] = [
  {
    label: "Players",
    layout: "track",
    options: [
      { value: "null", name: "Any" },
      ...PLAYER_COUNTS.map((count) => ({
        value: String(count),
        name: String(count),
        icon: count === 1 ? ("person" as const) : ("people" as const),
        ariaLabel: count === 1 ? "1 player" : `${count} players`,
      })),
    ],
    selectedExpr: "draft.players === $value",
    selectExpr: "setDraftPlayers($value)",
  },
  {
    label: "Opponent",
    layout: "chips",
    options: FILTER_OPPONENTS.map((opponent) => ({
      value: quoted(opponent.key),
      name: opponent.name,
      icon: opponent.key === "DARTBOT" ? ("bot" as const) : ("person" as const),
    })),
    selectedExpr: "draft.opponents.includes($value)",
    selectExpr: "toggleDraftOpponent($value)",
  },
  DIFFICULTY_GROUP,
  skillGroup(FILTER_SKILLS),
  {
    label: "Order",
    layout: "track",
    options: FILTER_ORDERS.map((order) => ({
      value: quoted(order.key),
      name: order.name,
    })),
    selectedExpr: "draft.order === $value",
    selectExpr: "setDraftOrder($value)",
  },
];
