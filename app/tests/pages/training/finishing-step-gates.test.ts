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

/**
 * The `<GameStepPanel panel="…">` element that mounts one game: only markup
 * inside it can reach that game's own store methods.
 */
function panelScope(source: string, panel: string): string {
  const scope = [
    ...source.matchAll(/<GameStepPanel\b[\s\S]*?<\/GameStepPanel>/g),
  ]
    .map((match) => match[0])
    .find((candidate) => candidate.includes(`panel="${panel}"`));
  if (!scope) throw new Error(`GameStepPanel for ${panel} not found`);
  return scope;
}

/**
 * TUOD's scope as rendered: `GameStepPanel` hands its
 * `description` to `RoutineCompletionStates`, which renders the
 * `showFinishConfirm` dialog only when it has one, so that component's markup counts as part of the scope only in that case.
 */
function tuodGateMarkup(source: string): string {
  const scope = panelScope(source, "tuod");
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

describe("the Speed 501 step", () => {
  it("mounts the same confirms the standalone 501 page mounts", () => {
    const standalone = read("../../../src/pages/games/501/play/index.astro");
    expect(standalone).toContain("<FiveOhOneConfirms");
    expect(panelScope(routinePage, "five-oh-one")).toContain(
      "<FiveOhOneConfirms",
    );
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
