import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildExecutionPlan } from "../../scripts/seed";

const seedsDir = fileURLToPath(
  new URL("../../../database/seeds", import.meta.url),
);
const runnerSource = readFileSync(
  fileURLToPath(new URL("../../scripts/seed.ts", import.meta.url)),
  "utf8",
);
const seedNames = readdirSync(seedsDir)
  .filter((name) => name.endsWith(".sql"))
  .sort();

/**
 * `npm run db:seed` once carried a hardcoded file list that stopped at `0004`,
 * so two later seeds were never applied. This guards against the runner
 * drifting from the directory again. File names are proved in
 * `sql-files.test.ts`.
 */
describe("seed runner", () => {
  it("finds seed files to apply", () => {
    expect(seedNames.length).toBeGreaterThan(0);
  });

  it("reads the seeds directory rather than hardcoding a list", () => {
    expect(runnerSource).toContain("readdirSync");
    expect(runnerSource).not.toMatch(/"\.\.\/database\/seeds\/\d{4}_/);
  });

  it("runs every file twice, so a seed's forward reference to a later file's row resolves on the second pass", () => {
    const files = ["0007_ruleset_version_capabilities.sql", "0013_new.sql"];
    expect(buildExecutionPlan(files)).toEqual([...files, ...files]);
  });
});
