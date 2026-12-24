import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * The routine's Finishing step mounts the whole TUOD play store
 * (`game-step.data.ts`'s `gameStep()` wraps `tuodPlay()`), so it inherits
 * that store's confirm gates: `recordDart`/`submitVisit` refuse to record
 * and raise `showFinishConfirm` / `showDoubleConfirm` instead, and only the
 * dialog those flags render can call `confirmFinish()` / `confirmDouble()`
 * back.
 *
 * `games/tuod/play` renders both dialogs; the routine page once rendered
 * neither, so the session-ending dart raised `showFinishConfirm` against
 * nothing: `finished` never turned true, the darts were never uploaded, the
 * step never completed, and the routine hung on a live header clock with
 * abandon as the only exit. This suite pins the two pages to the same gate
 * list — a gate TUOD can enter must be answerable from inside the routine
 * too.
 */

function read(relativePath: string): string {
  return readFileSync(
    fileURLToPath(new URL(relativePath, import.meta.url)),
    "utf8",
  );
}

const standalonePage = read("../../../src/pages/games/tuod/play/index.astro");
const routinePage = read(
  "../../../src/pages/training/routines/play/index.astro",
);
const completionStates = read(
  "../../../src/components/layout/training/routines/RoutineCompletionStates.astro",
);

const gameStepPanel = read(
  "../../../src/components/layout/training/routines/GameStepPanel.astro",
);

/**
 * The routine page's `GameStepPanel` that mounts TUOD's own interface. The
 * panel puts its slot inside `x-data="game"`, and only markup in there can
 * reach the game's own store methods.
 */
function tuodPanel(source: string): string {
  const panels = source.match(/<GameStepPanel\b[\s\S]*?<\/GameStepPanel>/g);
  const panel = panels?.find((candidate) =>
    candidate.includes("<TenUpOneDown"),
  );
  if (!panel)
    throw new Error("GameStepPanel containing TenUpOneDown not found");
  return panel;
}

/**
 * TUOD's panel as rendered: `GameStepPanel` hands its `description` to
 * `RoutineCompletionStates`, which renders its `showFinishConfirm` dialog only
 * when that is non-empty, so the component's markup counts as part of the
 * scope only in that case.
 */
function tuodGateMarkup(source: string): string {
  const panel = tuodPanel(source);
  return /^<GameStepPanel\b[^>]*\bdescription="[^"]+"/.test(panel)
    ? panel + completionStates
    : panel;
}

/**
 * Each TUOD gate flag, with the dialog that answers it. The confirm handler
 * itself lives in `CheckoutConfirm` (`confirmDouble()`); `ConfirmDialog` is
 * generic, so its page passes `confirmFinish()` in — asserted separately
 * below.
 */
const GATES = [
  { flag: "showFinishConfirm", dialog: "<ConfirmDialog" },
  { flag: "showDoubleConfirm", dialog: "<CheckoutConfirm" },
];

describe("Balanced Training's Finishing step", () => {
  it("renders its slot and completion states inside the game's scope", () => {
    const scope = gameStepPanel.slice(
      gameStepPanel.indexOf('x-data="game"'),
      gameStepPanel.lastIndexOf("</div>"),
    );
    expect(scope).toContain("<slot />");
    expect(scope).toMatch(
      /<RoutineCompletionStates\b[^>]*\bdescription=\{description\}/,
    );
  });

  it.each(GATES)(
    "answers the $flag gate the standalone TUOD page answers",
    ({ flag, dialog }) => {
      expect(standalonePage).toContain(`x-show="${flag}"`);
      expect(standalonePage).toContain(dialog);

      const scope = tuodGateMarkup(routinePage);
      expect(scope).toContain(`x-show="${flag}"`);
      expect(scope).toContain(dialog);
    },
  );

  it("hands its finish dialog the store's own confirm and cancel", () => {
    const scope = tuodGateMarkup(routinePage);

    expect(scope).toContain('onConfirm="confirmFinish()"');
    expect(scope).toContain('onCancel="cancelFinish()"');
  });
});
