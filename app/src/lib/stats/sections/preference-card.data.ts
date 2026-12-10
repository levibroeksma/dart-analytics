import { aimOpenRows } from "@lib/stats/x01/aim-open-rows";
import { pictureBars } from "@lib/stats/x01/aim-pictures";
import { aimSection } from "@lib/stats/sections/aim-section";
import { formatRate } from "@lib/stats/x01/format";
import { preferenceCard } from "@lib/stats/x01/preference-card";
import type {
  AimOpenRow,
  AimRows,
  AimTableRow,
  PictureBar,
  PreferenceCard,
} from "@lib/types";

/** Alpine scope of the double preference card: `double-preference` reduced to its card. */
export function preferenceCardSection() {
  const section = aimSection("double-preference");
  const getters = {
    get picture(): PictureBar[] {
      return pictureBars(
        this.card.rows.map((row) => ({ label: row.label, value: row.left })),
        64,
      );
    },
    get card(): PreferenceCard {
      return preferenceCard((this as unknown as { rows: AimRows }).rows);
    },
    get headline(): string {
      return this.card.headline ?? "—";
    },
    get caption(): string {
      return `Doubles left, ${this.card.left} visits`;
    },
    get table(): AimTableRow[] {
      return this.card.rows.map((row) => ({
        label: row.label,
        count: row.left,
        cells: [
          String(row.splitAway),
          formatRate(row.splitRate),
          `${row.hits}/${row.attempts}`,
        ],
      }));
    },
    get openRows(): AimOpenRow[] {
      return aimOpenRows(
        this.table,
        ["Split away", "Split rate", "Hits/attempts"],
        { value: 1 },
      );
    },
  };
  return Object.defineProperties(
    section,
    Object.getOwnPropertyDescriptors(getters),
  ) as typeof section & typeof getters;
}
