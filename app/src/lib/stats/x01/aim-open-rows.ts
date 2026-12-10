import { pictureBars } from "./aim-pictures";
import type { AimOpenLayout, AimOpenRow, AimTableRow } from "./types";

const SECTOR_HEIGHT = 16;

/** Sentence case for an upper-case label, underscores as spaces; other labels unchanged. */
function sentence(label: string): string {
  if (label !== label.toUpperCase()) return label;
  const text = label.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function rate(value: string | null): number | null {
  if (value === null || !value.endsWith("%")) return null;
  const percent = parseFloat(value);
  return Number.isNaN(percent) ? null : Math.max(0, Math.min(100, percent));
}

function sectorBars(cell: string | undefined) {
  const counts = (cell ?? "").split(" ").filter(Boolean);
  return pictureBars(
    counts.map((count, sector) => ({
      label: String(sector),
      value: Number(count),
    })),
    SECTOR_HEIGHT,
  );
}

/** The row's group and label: `basis · rest` splits when grouping, else the whole label. */
function groupAndLabel(label: string, group: string | undefined) {
  if (!group) return { group: null, label: sentence(label) };
  const split = /^(.*) · (.*)$/.exec(label);
  return split
    ? { group: sentence(split[1]!), label: capital(split[2]!) }
    : { group, label };
}

/**
 * The rows of an open aim card from its overlay table: the `value` cell goes
 * to the right with its percent as a bar, the `sectors` cell becomes a strip
 * of bars, the other cells keep their `headers`. With `group`, `basis · rest`
 * labels are grouped under their basis and plain labels under `group`; only
 * the first row of each group carries the heading.
 */
export function aimOpenRows(
  table: AimTableRow[],
  headers: string[],
  layout: AimOpenLayout,
): AimOpenRow[] {
  const named = table.map((line) => groupAndLabel(line.label, layout.group));
  return table.map((line, index) => {
    const { group, label } = named[index]!;
    const value =
      layout.value === null ? null : (line.cells[layout.value] ?? null);
    const skip = [layout.value, layout.sectors];
    return {
      group: group !== (named[index - 1]?.group ?? null) ? group : null,
      label,
      count: line.count,
      value,
      bar: rate(value),
      shares: layout.shares?.[index] ?? [],
      cells: line.cells.flatMap((cell, column) =>
        skip.includes(column)
          ? []
          : [{ label: headers[column] ?? "", value: cell }],
      ),
      sectors:
        layout.sectors === undefined
          ? []
          : sectorBars(line.cells[layout.sectors]),
    };
  });
}
