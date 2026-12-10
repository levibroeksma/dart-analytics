import { aimOpenRows } from "@lib/stats/x01/aim-open-rows";
import { ringDash } from "@lib/stats/x01/aim-pictures";
import { aimSection } from "@lib/stats/sections/aim-section";
import { formatRate } from "@lib/stats/x01/format";
import { setupCard } from "@lib/stats/x01/setup-card";
import type { AimOpenRow, AimRows, AimTableRow, SetupCard } from "@lib/types";

/** Alpine scope of the setup card: `setup-success` reduced to its card. */
export function setupCardSection() {
  const section = aimSection("setup-success");
  const getters = {
    get picture(): string {
      return ringDash(this.card.headline);
    },
    get card(): SetupCard {
      return setupCard((this as unknown as { rows: AimRows }).rows);
    },
    get headline(): string {
      return formatRate(this.card.headline);
    },
    get caption(): string {
      return `Good leave ${formatRate(this.card.goodLeave)}, ${this.card.visits} visits`;
    },
    get table(): AimTableRow[] {
      return this.card.groups.map((group) => ({
        label: `${group.basis} · ${group.kind}`,
        count: group.attempts,
        cells: [formatRate(group.rate), `${group.hits}/${group.attempts}`],
      }));
    },
    get openRows(): AimOpenRow[] {
      return aimOpenRows(this.table, ["Hit", "Hits/attempts"], { value: 0 });
    },
  };
  return Object.defineProperties(
    section,
    Object.getOwnPropertyDescriptors(getters),
  ) as typeof section & typeof getters;
}
