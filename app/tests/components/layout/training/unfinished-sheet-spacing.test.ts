import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The build drops a line break between text and a tag, so the space before
 * "from <date>" must be written out (#1670). `.astro` carries no render test
 * (D101), so this pins the source.
 */
const beforeDate = (path: string, label: string) => {
  const source = readFileSync(
    new URL(
      `../../../../src/components/layout/training/${path}`,
      import.meta.url,
    ),
    "utf8",
  );
  return source.match(
    new RegExp(`(\\S+(?: "\\})?)\\s*<span\\s+x-show="${label}\\(\\)"`),
  )?.[1];
};

describe("unfinished sheets", () => {
  it.each([
    ["routines/OpenRoutineModal.astro", "openRoutineStartedLabel"],
    ["exercises/BlockedStepModal.astro", "blockingStartedLabel"],
  ])("%s keeps a space before the date", (path, label) => {
    expect(beforeDate(path, label)).toMatch(/\{" "\}$/);
  });
});
