// @vitest-environment jsdom
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { GAME_STEP_ADAPTERS } from "@lib/training/routines/adapters/game-step.registry";
import { ROUTINE_GAME_STEPS } from "@services/routines/game-step";

const SRC = join(__dirname, "../../../../../src");
const CLIENT = join(SRC, "lib/training/routines/games");
const SERVER = join(SRC, "services/routines/games");
const PANELS = join(SRC, "components/layout/training/routines/games");

/** The panel each `games/*.astro` file renders for, one per `x-if` block it holds. */
const panels = readdirSync(PANELS).flatMap((name) =>
  [
    ...readFileSync(join(PANELS, name), "utf8").matchAll(
      /x-if="adapter\?\.panel === '([^']+)' && game"/g,
    ),
  ].map((match) => match[1]),
);

describe("game step registry", () => {
  it("collects every file, none lost to a duplicate key", () => {
    const files = readdirSync(CLIENT).sort();
    expect(files.length).toBeGreaterThanOrEqual(8);
    expect(Object.keys(GAME_STEP_ADAPTERS)).toHaveLength(files.length);
    expect(readdirSync(SERVER).sort()).toEqual(files);
    expect(Object.keys(ROUTINE_GAME_STEPS)).toHaveLength(files.length);
  });

  it("has the same games on the client, the server and the play page", () => {
    const client = Object.keys(GAME_STEP_ADAPTERS).sort();
    expect(
      Object.keys(ROUTINE_GAME_STEPS)
        .map((key) => `GAME:${key}`)
        .sort(),
    ).toEqual(client);
    expect(panels.sort()).toEqual(client);
  });
});
