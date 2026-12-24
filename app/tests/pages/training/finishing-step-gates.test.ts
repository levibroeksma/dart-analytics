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
const STEPS = "../../../src/components/layout/training/routines/games";
const tuodStep = read(`${STEPS}/TenUpOneDownStep.astro`);
const fiveOhOneStep = read(`${STEPS}/FiveOhOneStep.astro`);
const completionStates = read(
  "../../../src/components/layout/training/routines/RoutineCompletionStates.astro",
);

const gameStepPanel = read(
  "../../../src/components/layout/training/routines/GameStepPanel.astro",
);

/**
 * The one `GameStepPanel` that mounts TUOD's own interface. The panel is the
 * step's `x-data="game"` scope (asserted below), so only markup slotted into
 * it, or rendered by it, can reach that game's own store methods.
 */
function tuodScope(source: string): string {
  const panels = source.match(/<GameStepPanel\b[\s\S]*?<\/GameStepPanel>/g);
  const scope = panels?.find((panel) => panel.includes("<TenUpOneDown"));
  if (!scope) {
    throw new Error("GameStepPanel containing TenUpOneDown not found");
  }
  return scope;
}

/**
 * TUOD's scope as rendered: `RoutineCompletionStates` renders its
 * `showFinishConfirm` dialog only when given a non-empty `description`, which
 * `GameStepPanel` passes on, so the component's markup counts as part of the
 * scope only in that case.
 */
function tuodGateMarkup(source: string): string {
  const scope = tuodScope(source);
  return /<GameStepPanel\b[^>]*\bdescription="[^"]+"/.test(scope)
    ? scope + completionStates
    : scope;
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
  it("wraps the slot in the game scope and passes the description on", () => {
    const scope = gameStepPanel.indexOf('x-data="game"');
    expect(scope).toBeGreaterThan(-1);
    expect(gameStepPanel.indexOf("<slot />")).toBeGreaterThan(scope);
    expect(gameStepPanel).toMatch(
      /<RoutineCompletionStates\s+description=\{description\}/,
    );
  });

  it.each(GATES)(
    "answers the $flag gate the standalone TUOD page answers",
    ({ flag, dialog }) => {
      expect(standalonePage).toContain(`x-show="${flag}"`);
      expect(standalonePage).toContain(dialog);

      const scope = tuodGateMarkup(tuodStep);
      expect(scope).toContain(`x-show="${flag}"`);
      expect(scope).toContain(dialog);
    },
  );

  it("hands its finish dialog the store's own confirm and cancel", () => {
    const scope = tuodGateMarkup(tuodStep);

    expect(scope).toContain('onConfirm="confirmFinish()"');
    expect(scope).toContain('onCancel="cancelFinish()"');
  });
});

describe("the Speed 501 step", () => {
  it("mounts the same confirms the standalone 501 page mounts", () => {
    const standalone = read("../../../src/pages/games/501/play/index.astro");
    const step = fiveOhOneStep
      .match(/<GameStepPanel\b[\s\S]*?<\/GameStepPanel>/g)
      ?.find((panel) => panel.includes("<FiveOhOne\n"));
    expect(standalone).toContain("<FiveOhOneConfirms");
    expect(step).toContain("<FiveOhOneConfirms");
  });

  it("answers both gates 501 can raise", () => {
    const confirms = read(
      "../../../src/components/layout/games/FiveOhOneConfirms.astro",
    );
    expect(confirms).toContain('x-show="showDoubleConfirm"');
    expect(confirms).toContain('onConfirm="confirmMatchFinish()"');
    expect(confirms).toContain('onCancel="cancelMatchFinish()"');
  });
});
