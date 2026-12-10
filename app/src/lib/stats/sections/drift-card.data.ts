import { aimOpenRows } from "@lib/stats/x01/aim-open-rows";
import { driftMarks } from "@lib/stats/x01/aim-pictures";
import { aimSection } from "@lib/stats/sections/aim-section";
import { driftLine } from "@lib/stats/x01/drift-line";
import { driftCard } from "@lib/stats/x01/drift-card";
import type { AimOpenRow, AimRows, DriftCard, DriftMarks } from "@lib/types";

/** Alpine scope of the aim drift card: `aim-drift` reduced to its card. */
export function driftCardSection() {
  const section = aimSection("aim-drift");
  const getters = {
    get picture(): DriftMarks | null {
      return driftMarks(this.card.byDart[0], 120);
    },
    get card(): DriftCard {
      return driftCard((this as unknown as { rows: AimRows }).rows);
    },
    get headline(): string {
      return this.card.headline ?? "—";
    },
    get caption(): string {
      return `1st dart drift, ${this.card.n} darts`;
    },
    get table() {
      const { byDart, byBasis } = this.card;
      return [
        ...byDart.map((row) => driftLine(row, `Dart ${row.dart}`)),
        ...byBasis.map((row) =>
          driftLine(row, `${row.basis} · dart ${row.dart}`),
        ),
      ];
    },
    get openRows(): AimOpenRow[] {
      return aimOpenRows(this.table, ["Across", "Down", "Spread"], {
        value: null,
        group: "All targets",
      });
    },
  };
  return Object.defineProperties(
    section,
    Object.getOwnPropertyDescriptors(getters),
  ) as typeof section & typeof getters;
}
