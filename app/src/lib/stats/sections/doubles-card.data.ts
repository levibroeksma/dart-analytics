import { aimOpenRows } from "@lib/stats/x01/aim-open-rows";
import { pictureBars } from "@lib/stats/x01/aim-pictures";
import { aimSection } from "@lib/stats/sections/aim-section";
import { formatRate } from "@lib/stats/x01/format";
import { doublesCard } from "@lib/stats/x01/doubles-card";
import type {
  AimOpenRow,
  AimRows,
  AimTableRow,
  DoublesCard,
  PictureBar,
} from "@lib/types";

/** Alpine scope of the doubles card: `double-accuracy` reduced to its card. */
export function doublesCardSection() {
  const section = aimSection("double-accuracy");
  const getters = {
    get picture(): PictureBar[] {
      return pictureBars(
        this.card.rows.map((row) => ({ label: row.label, value: row.rate })),
        64,
      );
    },
    get card(): DoublesCard {
      return doublesCard((this as unknown as { rows: AimRows }).rows);
    },
    get headline(): string {
      return formatRate(this.card.headline);
    },
    get caption(): string {
      return this.card.caption ?? `Doubles, ${this.card.darts} darts`;
    },
    get table(): AimTableRow[] {
      return this.card.rows.map((row) => ({
        label: row.label,
        count: row.darts,
        cells: [
          formatRate(row.rate),
          `${row.inside}/${row.within}/${row.outside}`,
          row.sectors.join(" "),
        ],
      }));
    },
    get openRows(): AimOpenRow[] {
      return aimOpenRows(
        this.table,
        ["Hit", "Misses in/within/out", "Miss sectors 0-7"],
        { value: 0, sectors: 2 },
      );
    },
  };
  return Object.defineProperties(
    section,
    Object.getOwnPropertyDescriptors(getters),
  ) as typeof section & typeof getters;
}
