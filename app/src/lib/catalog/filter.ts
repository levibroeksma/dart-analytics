import type { DifficultyLevel, FilterChip, FilterSheetGroup } from "@lib/types";

/** The difficulty levels a filter sheet offers, with their labels. */
const FILTER_LEVELS: readonly { level: DifficultyLevel; name: string }[] = [
  { level: 1, name: "Beginner" },
  { level: 2, name: "Intermediate" },
  { level: 3, name: "Advanced" },
  { level: 4, name: "Expert" },
];

/** A catalog tag a filter sheet offers: its key and its name. */
type FilterTag = { key: string; name: string };

/** An option's string value as the JS literal its Alpine expression needs. */
export const quoted = (key: string): string => `'${key}'`;

/** `list` with `value` added, or removed when already present. */
export function toggled<T>(list: readonly T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

/** An option's Alpine expression: `template` with `$value` replaced by the option's literal. */
export function bindOption(template: string, value: string): string {
  return template.replaceAll("$value", value);
}

/** The Difficulty facet, bound to the host scope's `draft.levels` and `toggleDraftLevel`. */
export const DIFFICULTY_GROUP: FilterSheetGroup = {
  label: "Difficulty",
  layout: "chips",
  options: FILTER_LEVELS.map((level) => ({
    value: String(level.level),
    name: level.name,
    level: level.level,
  })),
  selectedExpr: "draft.levels.includes($value)",
  selectExpr: "toggleDraftLevel($value)",
};

/** The Skill facet over `skills`, bound to the host scope's `draft.skills` and `toggleDraftSkill`. */
export function skillGroup(skills: readonly FilterTag[]): FilterSheetGroup {
  return {
    label: "Skill",
    layout: "chips",
    options: skills.map((skill) => ({
      value: quoted(skill.key),
      name: skill.name,
    })),
    selectedExpr: "draft.skills.includes($value)",
    selectExpr: "toggleDraftSkill($value)",
  };
}

/** One `level:` chip per chosen difficulty, easiest first. */
export function levelChips(levels: readonly DifficultyLevel[]): FilterChip[] {
  return FILTER_LEVELS.filter((entry) => levels.includes(entry.level)).map(
    (entry) => ({ key: `level:${entry.level}`, label: entry.name }),
  );
}

/** One chip per chosen tag, in the order of `tags`, keyed `<facet>:<tag key>`. */
export function tagChips(
  facet: string,
  tags: readonly FilterTag[],
  chosen: readonly string[],
): FilterChip[] {
  return tags
    .filter((tag) => chosen.includes(tag.key))
    .map((tag) => ({ key: `${facet}:${tag.key}`, label: tag.name }));
}
