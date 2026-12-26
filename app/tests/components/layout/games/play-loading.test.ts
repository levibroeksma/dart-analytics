import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = fileURLToPath(new URL("../../../../", import.meta.url));
const read = (path: string) => readFileSync(join(appRoot, path), "utf8");

/**
 * A play page while its game loads (Landscape Games.html, "Loading", in the
 * Darts Analytics Screens artifact). `.astro` carries no render test (D101),
 * so the source is pinned.
 */
describe("play page loading blocks (static source)", () => {
  const layout = read("src/layouts/GameLayout.astro");

  it("covers the values only while the stored game stands in", () => {
    expect(layout).toContain(":class={`${coveredExpr} && 'play-loading'`}");
    expect(layout).toMatch(/:aria-busy=\{coveredExpr\}/);
  });

  it("takes no input under the blocks, and keeps the exit button usable", () => {
    expect(layout).toMatch(/<main\s[^>]*:inert=\{coveredExpr\}/);
    expect(layout.match(/:inert=/g)).toHaveLength(1);
  });

  it("leaves a page without a loading state usable: undefined would bind an empty inert", () => {
    expect(layout).toMatch(
      /coveredExpr =\s*"Boolean\(\$data\.loadingReconciliation && \$data\.hasActiveSession\)"/,
    );
  });

  it("keeps the blocks still for people who turned motion off", () => {
    expect(read("src/styles/global.css")).toMatch(
      /@utility play-loading \{[\s\S]*?@media \(prefers-reduced-motion: no-preference\) \{\s*animation: play-loading/,
    );
  });

  it("says Loading... only when there is no stored game to show", () => {
    expect(
      read("src/components/layout/games/ReconciliationBlocked.astro"),
    ).toContain(
      "(loadingReconciliation && !hasActiveSession) || reconciliationFailed",
    );
  });
});
