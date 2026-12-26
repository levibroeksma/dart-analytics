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
    expect(layout).toMatch(/coveredExpr = waitingForSessionExpr/);
    expect(layout).toContain(":class={`(${coveredExpr}) && 'play-loading'`}");
    expect(layout).toMatch(/:aria-busy=\{coveredExpr\}/);
  });

  it("takes no input under the blocks, and keeps the exit button usable", () => {
    expect(layout).toMatch(/<main\s[^>]*:inert=\{coveredExpr\}/);
    expect(layout.match(/:inert=/g)).toHaveLength(1);
  });

  it("never passes Alpine an undefined inert, which it would switch on", () => {
    expect(layout.match(/waitingForSessionExpr =\s+"([^"]+)"/)?.[1]).toBe(
      "Boolean($data.loadingReconciliation && $data.hasActiveSession)",
    );
  });

  it("covers the routine page between two steps, and its ready screen while it loads", () => {
    const page = read("src/pages/training/routines/play/index.astro");
    expect(page.match(/ coveredExpr="([^"]+)"/)?.[1]).toBe("stepLoading()");
    expect(page.match(/titleCoveredExpr="([^"]+)"/)?.[1]).toBe(
      "loading || stepLoading()",
    );
    expect(page.includes("<StepLoadingPanel />")).toBe(true);
    const gate = read(
      "src/components/layout/training/routines/RoutineReadyGate.astro",
    );
    expect(gate.match(/\{\.\.\.covered\}/g)).toHaveLength(4);
    expect(gate.includes(':inert="loading"')).toBe(true);
  });

  it("keeps the blocks still for people who turned motion off", () => {
    expect(read("src/styles/global.css")).toMatch(
      /@utility loading-block \{[^}]*?@media \(prefers-reduced-motion: no-preference\) \{\s*animation: play-loading/,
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
