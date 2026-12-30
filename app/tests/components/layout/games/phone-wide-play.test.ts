import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const appRoot = fileURLToPath(new URL("../../../../", import.meta.url));
const read = (path: string) => readFileSync(join(appRoot, path), "utf8");
const training = (name: string) =>
  read(`src/components/layout/training/${name}.astro`);
const game = (name: string) =>
  read(`src/components/layout/games/${name}.astro`);

/**
 * Play pages on a phone on its side (Landscape Games.html, layout A, in the
 * Darts Analytics Screens artifact). `.astro` carries no render test (D101),
 * so the source is pinned.
 */
describe("phone-wide play layout (static source)", () => {
  it("applies to a short landscape screen, and only on an opted-in page", () => {
    expect(read("src/styles/global.css")).toMatch(
      /@custom-variant phone-wide \{\s*@media \(orientation: landscape\) and \(min-width: 35rem\) and \(height < 37\.5rem\) \{\s*&:where\(\[data-phone-wide\], \[data-phone-wide\] \*\) \{\s*@slot;/,
    );
  });

  it("is on for every play page through GameLayout", () => {
    const layout = read("src/layouts/GameLayout.astro");
    expect(layout).toMatch(/phoneWide = true/);
    expect(layout).toMatch(/<BaseLayout\s[^>]*phoneWide=\{phoneWide\}/);
    expect(read("src/layouts/BaseLayout.astro")).toMatch(
      /phoneWideMark = phoneWide \|\| undefined;[\s\S]*<body\s[^>]*data-phone-wide=\{phoneWideMark\}/,
    );
    for (const slug of readdirSync(join(appRoot, "src/pages/games"))) {
      if (slug.endsWith(".astro") || slug.startsWith("[")) continue;
      expect(read(`src/pages/games/${slug}/play/index.astro`)).not.toMatch(
        /phoneWide/,
      );
    }
  });

  it.each(["routines/play", "quick-subtract", "checkout-trivia"])(
    "is on for training/%s",
    (path) => {
      expect(read(`src/pages/training/${path}/index.astro`)).not.toMatch(
        /phoneWide/,
      );
    },
  );

  it("gives mark rows columns of their own, and fills the card with them", () => {
    expect(game("MarksPlayScreen")).toMatch(/^ {2}marks$/m);
    expect(game("SeatedPlayScreen")).toContain(
      'marks ? "marks" : hasRows ? "table" : "tiles"',
    );
    const rows = game("MarkRows");
    for (const part of ["", "-row", "-label", "-pip"])
      expect(rows).toContain(`phone-wide:marks-fit${part}`);
    expect(rows).toContain("'--rows': ${rowsExpr}.length");
  });

  it("draws mark rows as tiles on a tablet in landscape", () => {
    const rows = game("MarkRows");
    for (const part of ["tiles", "tile", "tile-label", "tile-pip"])
      expect(rows).toMatch(new RegExp(`tablet-wide:marks-${part}[ "]`));
    expect(rows).toContain("'--tile-rows': Math.ceil(${rowsExpr}.length / 2)");
    expect(rows).toContain(
      "opponentMarks != null && 'tablet-wide:marks-tiles-1v1'",
    );
  });

  it("runs the header over the full width", () => {
    const layout = read("src/layouts/GameLayout.astro");
    expect(layout).toMatch(
      /max-w-lg flex-col tablet:max-w-none phone-wide:max-w-none/,
    );
    expect(layout).toMatch(/phone-wide:px-safe/);
  });

  it("splits the screen in two equal halves: scores, then dart strip and input", () => {
    const screen = game("SeatedPlayScreen");
    expect(screen).toMatch(/phone-wide:grid phone-wide:grid-cols-2/);
    const [, scores, input] = screen.split("<div class={sideClass}>");
    expect(scores).toMatch(/<SplitScoreboard/);
    expect(scores).toMatch(/<slot name="panel" \/>/);
    expect(input).toMatch(
      /<slot \/>[\s\S]*<BotBoardPanel[\s\S]*<BoardInputPanel/,
    );
  });

  it("keeps the board keys in one row under the board", () => {
    const board = game("BoardInputPanel");
    const row = board.indexOf("grid-flow-col");
    expect(row).toBeGreaterThan(board.indexOf("<DartBoard"));
    expect(board.slice(row)).toMatch(
      /^grid-flow-col gap-2 tablet:h-16 tablet:gap-3 phone-wide:h-10/,
    );
    expect(board).not.toMatch(/phone-wide:grid-flow-row/);
  });

  it("shows result stats beside the title, score and actions", () => {
    const shell = game("ResultsModalShell");
    expect(shell).toMatch(/<Modal\s[^>]*\bsplit\b/);
    expect(shell).toMatch(/phone-wide:sheet-split-body[\s\S]*<slot \/>/);
    expect(game("result-modals/FiveOhOneResults")).toMatch(/slot="score"/);
    expect(game("ComparisonSummary")).toMatch(
      /phone-wide:hidden[\s\S]*<LegsScore/,
    );
  });

  it("shows the whole bull-off board beside its controls", () => {
    const starter = game("StarterStep");
    expect(starter).toMatch(/<Modal\s[^>]*\bsplit\b/);
    expect(starter).toMatch(
      /aspect-square[^"]*phone-wide:sheet-split-body[^"]*phone-wide:w-bull-board/,
    );
  });
});

/** Landscape Training.html in the same artifact. */
describe("phone-wide training layout (static source)", () => {
  const halves =
    /phone-wide:grid phone-wide:grid-cols-2 phone-wide:grid-rows-1/;

  it("puts an exercise's card left, the dart strip and the board right", () => {
    const shell = training("exercises/ExercisePanelShell");
    expect(halves.test(shell)).toBe(true);
    const [card, input] = shell.split('<div class="contents phone-wide:flex');
    expect(card.includes("<SinglePlayerDisplay")).toBe(true);
    expect(/<VisitPreview[\s\S]*<BoardInputPanel/.test(input)).toBe(true);
  });

  it("gives Warm-Up a section card only on a phone on its side", () => {
    const panel = training("exercises/WarmUpPanel");
    expect(halves.test(panel)).toBe(true);
    expect(
      /<SinglePlayerDisplay\s+class="hidden phone-wide:grid"/.test(panel),
    ).toBe(true);
    expect(panel.match(/warmUpSection\(\)\.\w+/g)?.sort()).toEqual([
      "warmUpSection().name",
      "warmUpSection().next",
      "warmUpSection().position",
      "warmUpSection().remaining",
      "warmUpSection().targets",
    ]);
  });

  it("moves a game step's subtitle into the header", () => {
    expect(
      /phone-wide:hidden"\s+x-effect="stepDetail = subtitle\(\)"/.test(
        training("routines/GameStepPanel"),
      ),
    ).toBe(true);
    expect(
      /gameDetailExpr="stepDetail"/.test(
        read("src/pages/training/routines/play/index.astro"),
      ),
    ).toBe(true);
    expect(
      /class="hidden uppercase phone-wide:inline"\s+x-text=\{`\$\{gameDetailExpr\}/.test(
        read("src/layouts/GameLayout.astro"),
      ),
    ).toBe(true);
  });

  it("gives the ready screen two cards: the centred steps, then title and slide", () => {
    const gate = training("routines/RoutineReadyGate");
    expect(/phone-wide:grid-cols-2 phone-wide:grid-rows-fill/.test(gate)).toBe(
      true,
    );
    expect(/phone-wide:col-start-1 phone-wide:row-span-2/.test(gate)).toBe(
      true,
    );
    expect(/phone-wide:col-start-2 phone-wide:row-start-2/.test(gate)).toBe(
      true,
    );
    expect(
      /class="glass absolute[^"]* col-start-2 col-end-3 hidden[^"]*phone-wide:block"/.test(
        gate,
      ),
    ).toBe(true);
    expect(gate.includes("phone-wide:glass")).toBe(true);
    expect(gate.includes("phone-wide:justify-center-safe")).toBe(true);
  });

  it.each(["routines/RoutineSummaryModal", "trivia/QuickSubtract"])(
    "shows the results of %s beside their title and buttons",
    (name) => {
      const source = training(name);
      expect(/<Modal\s[^>]*\bsplit\b/.test(source)).toBe(true);
      expect(source.includes("phone-wide:sheet-split-body")).toBe(true);
    },
  );

  it("puts the list and the buttons of Checkout Trivia's results right of the score", () => {
    const source = training("trivia/CheckoutTriviaResults");
    for (const side of ["phone-wide", "tablet-wide"]) {
      expect(source).toMatch(new RegExp(`<Modal\\s[^>]*${side}:results-split`));
      expect(source.split(`${side}:results-split-side`)).toHaveLength(2);
    }
    expect(read("src/styles/global.css")).toMatch(
      /results-split-side \{\s*grid-column: 1;/,
    );
  });

  it.each(["QuickSubtract", "CheckoutTrivia"])(
    "puts the question of %s beside its answer keys",
    (name) => {
      expect(halves.test(training(`trivia/${name}`))).toBe(true);
    },
  );
});
