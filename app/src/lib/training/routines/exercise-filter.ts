import {
  DIFFICULTY_GROUP,
  levelChips,
  quoted,
  skillGroup,
  tagChips,
} from "@lib/catalog/filter";
import type {
  AxisKey,
  CatalogGroup,
  ExerciseFilter,
  ExerciseOrder,
  FilterChip,
  FilterSheetGroup,
} from "@lib/types";

/** The session roles offered: `CORE` is left out, since nearly every exercise carries it. */
const FILTER_ROLES: readonly { key: string; name: string }[] = [
  { key: "WARM_UP", name: "Warm-up" },
  { key: "FINISHER", name: "Finisher" },
  { key: "BENCHMARK", name: "Benchmark" },
];

/** The skills offered: catalog `SKILL` tag keys with their names. */
const FILTER_SKILLS: readonly { key: string; name: string }[] = [
  { key: "SCORING", name: "Scoring" },
  { key: "SWITCHING", name: "Switching" },
  { key: "DOUBLES", name: "Doubles" },
  { key: "CHECKOUT", name: "Checkout" },
  { key: "ACCURACY", name: "Accuracy" },
  { key: "BULL", name: "Bull" },
  { key: "CONTROL", name: "Control" },
];

/** The orders offered, with their labels. */
const FILTER_ORDERS: readonly { key: ExerciseOrder; name: string }[] = [
  { key: "A_Z", name: "A–Z" },
  { key: "EASIEST", name: "Easiest" },
  { key: "HARDEST", name: "Hardest" },
];

/** A filter that keeps every exercise, by name. */
export function emptyExerciseFilter(): ExerciseFilter {
  return { roles: [], levels: [], skills: [], order: "A_Z" };
}

/** A deep copy, so the sheet's draft never aliases the applied filter. */
export function copyExerciseFilter(filter: ExerciseFilter): ExerciseFilter {
  return {
    roles: [...filter.roles],
    levels: [...filter.levels],
    skills: [...filter.skills],
    order: filter.order,
  };
}

function hasAnyTag(
  group: CatalogGroup,
  axis: AxisKey,
  keys: readonly string[],
): boolean {
  return (
    keys.length === 0 ||
    group.tags.some((tag) => tag.axis === axis && keys.includes(tag.key))
  );
}

/** Orders cards by their easiest or hardest row; a card with no known level goes last. */
function byLevel(order: "EASIEST" | "HARDEST") {
  const sign = order === "EASIEST" ? 1 : -1;
  const rank = (group: CatalogGroup) =>
    Math.min(
      ...group.entries.map((entry) =>
        entry.level === null ? Infinity : sign * entry.level,
      ),
    );
  return (a: CatalogGroup, b: CatalogGroup) => {
    const [first, second] = [rank(a), rank(b)];
    return first === second ? 0 : first - second;
  };
}

/**
 * The picker cards that pass the filter. Role and skill test the card's tags;
 * difficulty tests each row, so a card keeps only its matching templates and
 * goes when none is left. `A_Z` keeps the input order, which is by name.
 */
export function filterCatalogGroups(
  groups: readonly CatalogGroup[],
  filter: ExerciseFilter,
): CatalogGroup[] {
  const { roles, levels, skills, order } = filter;
  const shown = groups
    .filter(
      (group) =>
        hasAnyTag(group, "SESSION_ROLE", roles) &&
        hasAnyTag(group, "SKILL", skills),
    )
    .map((group) => ({
      ...group,
      entries: group.entries.filter(
        (entry) =>
          levels.length === 0 ||
          (entry.level !== null && levels.includes(entry.level)),
      ),
    }))
    .filter((group) => group.entries.length > 0);
  return order === "A_Z" ? shown : shown.sort(byLevel(order));
}

/** How many facet values are set; the order is not a filter and never counts. */
export function activeExerciseFilterCount(filter: ExerciseFilter): number {
  return filter.roles.length + filter.levels.length + filter.skills.length;
}

/** The applied-filter chips, one per set facet value, in sheet order. */
export function exerciseFilterChips(filter: ExerciseFilter): FilterChip[] {
  return [
    ...tagChips("role", FILTER_ROLES, filter.roles),
    ...levelChips(filter.levels),
    ...tagChips("skill", FILTER_SKILLS, filter.skills),
  ];
}

/** The filter without the facet value a chip names. */
export function withoutExerciseChip(
  filter: ExerciseFilter,
  key: string,
): ExerciseFilter {
  return {
    roles: filter.roles.filter((role) => key !== `role:${role}`),
    levels: filter.levels.filter((level) => key !== `level:${level}`),
    skills: filter.skills.filter((skill) => key !== `skill:${skill}`),
    order: filter.order,
  };
}

/** The exercise filter sheet's facets, bound to `routineBuilder()`'s draft setters. */
export const EXERCISE_FILTER_GROUPS: readonly FilterSheetGroup[] = [
  {
    label: "Good for",
    layout: "chips",
    options: FILTER_ROLES.map((role) => ({
      value: quoted(role.key),
      name: role.name,
    })),
    selectedExpr: "draft.roles.includes($value)",
    selectExpr: "toggleDraftRole($value)",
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
