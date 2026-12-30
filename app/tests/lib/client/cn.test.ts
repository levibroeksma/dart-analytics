import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { cn } from "@client/cn";
import {
  MERGE_TOKENS,
  SELF_MERGING,
  UTILITY_GROUPS,
} from "@client/merge-tokens";

describe("cn", () => {
  it("merges conflicting tailwind classes", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("joins non-conflicting classes", () => {
    expect(cn("btn", "btn-primary")).toBe("btn btn-primary");
  });

  it.each([
    "hero",
    "title",
    "value",
    "tile",
    "card-title",
    "control",
    "eyebrow",
    "eyebrow-lg",
    "body-sm",
    "caption",
    "micro",
    "key",
    "key-label",
    "stat",
    "summary",
    "summary-lg",
    "numeral-1",
    "numeral-6",
  ])("keeps the %s type-scale size beside a text colour", (name) => {
    expect(cn(`text-${name}`, "text-foreground")).toBe(
      `text-${name} text-foreground`,
    );
  });

  it("still lets a later type-scale size replace an earlier one", () => {
    expect(cn("text-sm", "text-control")).toBe("text-control");
    expect(cn("text-eyebrow", "text-eyebrow-lg")).toBe("text-eyebrow-lg");
  });

  it("keeps D451 utilities beside the stock classes they sit with", () => {
    expect(cn("border-medium", "border-white/20")).toBe(
      "border-medium border-white/20",
    );
    expect(cn("px-4", "pt-safe", "pb-safe")).toBe("px-4 pt-safe pb-safe");
    expect(cn("px-4", "px-safe", "pb-safe", "pb-home-bar")).toBe(
      "px-safe pb-home-bar",
    );
    expect(
      cn("px-4 left-0 w-full", "px-beside-menu left-safe w-phone-rail"),
    ).toBe("px-beside-menu left-safe w-phone-rail");
    expect(cn("w-full phone-title-row", "builder-panes-titled")).toBe(
      "w-full builder-panes-titled",
    );
    expect(cn("w-full", "w-bull-board")).toBe("w-bull-board");
    expect(cn("grid-cols-2", "grid-cols-setting", "grid-cols-tile")).toBe(
      "grid-cols-tile",
    );
    expect(cn("shadow-none", "row-rule")).toBe("row-rule");
    expect(cn("pb-2", "pb-above-bars")).toBe("pb-above-bars");
    expect(cn("text-sm size-2", "marks-fit-label")).toBe(
      "size-2 marks-fit-label",
    );
    expect(cn("grid-cols-scoreboard", "grid-cols-scoreboard-marks")).toBe(
      "grid-cols-scoreboard-marks",
    );
    expect(cn("h-6", "marks-fit-row")).toBe("marks-fit-row");
    expect(cn("size-2", "marks-fit-pip")).toBe("marks-fit-pip");
    expect(cn("size-2", "marks-beside-pip", "marks-tile-pip")).toBe(
      "marks-tile-pip",
    );
    expect(cn("text-sm", "marks-tile-label")).toBe("marks-tile-label");
    expect(cn("grid", "marks-tiles", "marks-tile", "marks-numerals")).toBe(
      "grid marks-tiles marks-tile marks-numerals",
    );
    expect(cn("flex flex-1", "play-loading")).toBe("flex flex-1 play-loading");
    expect(cn("flex", "loading-block")).toBe("flex loading-block");
    expect(cn("fixed", "bottom-above-nav")).toBe("fixed bottom-above-nav");
  });

  it("keeps the tablet sizes, padding and square beside the phone ones", () => {
    const classes =
      "pb-nav w-full text-hero tablet:pt-tablet tablet:w-square-fit tablet:text-hero-lg tablet:text-foreground";
    expect(cn(classes)).toBe(classes);
    expect(cn("w-full", "w-square-fit")).toBe("w-square-fit");
    expect(cn("pb-nav", "pb-tablet")).toBe("pb-tablet");
  });

  it("lets a later deck depth or motion state replace an earlier one", () => {
    expect(
      cn("deck-card deck-depth-0 deck-rest", "deck-depth-2 deck-parked"),
    ).toBe("deck-card deck-depth-2 deck-parked");
  });

  it("keeps the tip slide utilities beside the deck card and the stock classes", () => {
    expect(cn("glass deck-card w-full tip-slide-out tip-slide-in")).toBe(
      "glass deck-card w-full tip-slide-out tip-slide-in",
    );
  });

  it("lets a later seat layer fade replace an earlier one", () => {
    expect(cn("seat-layer-out", "seat-layer-in")).toBe("seat-layer-in");
  });

  it("lets a later dart animation replace an earlier one", () => {
    expect(cn("animate-dart-fly", "animate-dart-stick")).toBe(
      "animate-dart-stick",
    );
  });

  it("lets the coin's lift state replace the other", () => {
    expect(cn("coin-up", "coin-down")).toBe("coin-down");
  });

  it("keeps glass-destructive and chip beside the stock classes they sit with", () => {
    expect(cn("glass-destructive", "size-10", "text-foreground")).toBe(
      "glass-destructive size-10 text-foreground",
    );
    expect(cn("chip", "px-2", "text-foreground")).toBe(
      "chip px-2 text-foreground",
    );
  });

  it("keeps the Stepper's glass-button-lg and text-stepper beside the classes they sit with", () => {
    expect(cn("glass-button-lg", "flex", "w-16", "rounded-full")).toBe(
      "glass-button-lg flex w-16 rounded-full",
    );
    expect(cn("text-stepper", "font-medium", "text-foreground")).toBe(
      "text-stepper font-medium text-foreground",
    );
  });

  it("keeps the #1230 batch tokens beside the classes they sit with", () => {
    expect(cn("text-overline", "font-semibold", "text-saving")).toBe(
      "text-overline font-semibold text-saving",
    );
    expect(cn("text-stat-label", "text-muted-foreground")).toBe(
      "text-stat-label text-muted-foreground",
    );
    expect(cn("animate-skpulse", "bg-saving")).toBe(
      "animate-skpulse bg-saving",
    );
    expect(cn("inset-well-muted", "btn-press-ring", "rounded-tile")).toBe(
      "inset-well-muted btn-press-ring rounded-tile",
    );
  });

  it("keeps glass-overlay beside the rounding and padding it sits with", () => {
    expect(cn("glass-overlay", "rounded-2xl", "p-4")).toBe(
      "glass-overlay rounded-2xl p-4",
    );
  });

  it("lets max-w-sheet replace a stock max width", () => {
    expect(cn("max-w-lg", "max-w-sheet")).toBe("max-w-sheet");
  });

  it("keeps catalog-grid beside the stock grid utilities", () => {
    expect(cn("catalog-grid grid gap-3")).toBe("catalog-grid grid gap-3");
  });

  it("lets bull-crop-board replace a component's own relative position", () => {
    expect(cn("relative touch-none", "bull-crop-board")).toBe(
      "touch-none bull-crop-board",
    );
  });

  it("lets the tablet title size replace its phone one", () => {
    expect(cn("text-title text-foreground", "text-title-lg")).toBe(
      "text-foreground text-title-lg",
    );
  });

  it("no longer registers the retired card-stack slabs", () => {
    expect(UTILITY_GROUPS).not.toHaveProperty("stack-slab-1");
    expect(UTILITY_GROUPS).not.toHaveProperty("stack-slab-2");
  });

  it("lets section-ring-inset replace stock inset and composes highlight-glow freely", () => {
    expect(cn("inset-0", "section-ring-inset")).toBe("section-ring-inset");
    expect(cn("fill-none", "highlight-glow")).toBe("fill-none highlight-glow");
  });

  it("lets section-ring-square replace stock size and composes section-ring-frame freely", () => {
    expect(cn("size-full", "section-ring-square")).toBe("section-ring-square");
    expect(cn("flex", "section-ring-frame")).toBe("flex section-ring-frame");
  });
});

describe("cn token registry stays in lockstep with global.css", () => {
  const css = readFileSync(
    new URL("../../../src/styles/global.css", import.meta.url),
    "utf8",
  );
  const theme = [...css.matchAll(/@theme[^{]*\{([\s\S]*?)\n\}/g)]
    .map((m) => m[1])
    .join("\n");
  const namespaces = Object.keys(MERGE_TOKENS).sort(
    (a, b) => b.length - a.length,
  );
  const namespaceOf = (name: string) =>
    namespaces.find((ns) => name.startsWith(`${ns}-`));

  function cssTokens(namespace: string): string[] {
    return [...theme.matchAll(/^\s*--([a-z0-9-]+):/gm)]
      .map((m) => m[1])
      .filter((name) => !name.includes("--"))
      .filter((name) => namespaceOf(name) === namespace)
      .map((name) => name.slice(namespace.length + 1))
      .sort();
  }

  const namespaceCases = Object.keys(MERGE_TOKENS) as Array<
    keyof typeof MERGE_TOKENS
  >;

  it.each(namespaceCases)(
    "registers exactly the --%s-* tokens global.css declares",
    (namespace) => {
      expect([...MERGE_TOKENS[namespace]].sort()).toEqual(cssTokens(namespace));
    },
  );

  it("leaves no Tailwind theme namespace unregistered", () => {
    const tailwindNamespaces = [
      "color",
      "font",
      "text",
      "font-weight",
      "tracking",
      "leading",
      "breakpoint",
      "container",
      "spacing",
      "radius",
      "shadow",
      "inset-shadow",
      "drop-shadow",
      "text-shadow",
      "blur",
      "perspective",
      "aspect",
      "ease",
      "animate",
      "background-image",
      "grid-template-columns",
      "grid-template-rows",
      "grid-template-rows",
    ].sort((a, b) => b.length - a.length);
    const unregistered = [...theme.matchAll(/^\s*--([a-z0-9-]+):/gm)]
      .map((m) => m[1])
      .filter((name) => !name.includes("--"))
      .filter((name) => {
        const ns = tailwindNamespaces.find((n) => name.startsWith(`${n}-`));
        return ns && !SELF_MERGING.includes(ns) && namespaceOf(name) !== ns;
      });
    expect(unregistered).toEqual([]);
  });

  it.each([
    ...[...theme.matchAll(/^\s*--color-([a-z0-9-]+):/gm)].map((m) => [
      `text-${m[1]}`,
      "text-sm",
      "text-sky-500",
    ]),
    ["font-display", "text-sm", "font-sans"],
    ["font-mono", "text-sm", "font-sans"],
  ])(
    "self-merges %s: keeps it beside %s, lets %s replace it",
    (cls, other, rival) => {
      expect(cn(cls, other)).toBe(`${cls} ${other}`);
      expect(cn(cls, rival)).toBe(rival);
    },
  );

  it("classifies exactly the @utility names global.css declares", () => {
    const declared = [...css.matchAll(/^@utility ([a-z0-9-]+)/gm)]
      .map((m) => m[1])
      .sort();
    expect(Object.keys(UTILITY_GROUPS).sort()).toEqual(declared);
  });

  const usage: Record<
    keyof typeof MERGE_TOKENS,
    { prefix: string; stock: string; colour?: string }
  > = {
    text: { prefix: "text", stock: "text-sm", colour: "text-foreground" },
    radius: { prefix: "rounded", stock: "rounded-lg" },
    shadow: { prefix: "shadow", stock: "shadow-lg", colour: "shadow-sky-500" },
    "text-shadow": {
      prefix: "text-shadow",
      stock: "text-shadow-lg",
      colour: "text-shadow-sky-500",
    },
    spacing: { prefix: "h", stock: "h-4" },
    animate: { prefix: "animate", stock: "animate-spin" },
    container: { prefix: "max-w", stock: "max-w-lg" },
    "grid-template-columns": { prefix: "grid-cols", stock: "grid-cols-2" },
    "grid-template-rows": { prefix: "grid-rows", stock: "grid-rows-2" },
    "background-image": {
      prefix: "bg",
      stock: "bg-linear-to-b",
      colour: "bg-surface",
    },
  };

  it.each(namespaceCases)(
    "lets each --%s-* token replace its stock sibling and keep its colour",
    (namespace) => {
      const { prefix, stock, colour } = usage[namespace];
      for (const token of MERGE_TOKENS[namespace]) {
        const cls = `${prefix}-${token}`;
        expect(cn(stock, cls)).toBe(cls);
        if (colour) expect(cn(cls, colour)).toBe(`${cls} ${colour}`);
      }
    },
  );

  it.each(["pill", "card", "tile", "inlay", "button"])(
    "merges the design-system radius rounded-%s with stock radii (D504)",
    (token) => {
      expect(cn("rounded-lg", `rounded-${token}`)).toBe(`rounded-${token}`);
      expect(cn(`rounded-${token}`, "rounded-sheet")).toBe("rounded-sheet");
    },
  );

  const groupSibling: Record<string, string> = {
    "border-w": "border-2",
    pt: "pt-2",
    pb: "pb-2",
    bottom: "bottom-0",
  };
  const grouped = Object.entries(UTILITY_GROUPS).filter(
    (entry): entry is [string, string] => entry[1] !== null,
  );

  it.each(grouped)(
    "lets @utility %s replace the rest of its %s group",
    (utility, group) => {
      const sibling = groupSibling[group];
      if (sibling) expect(cn(sibling, utility)).toBe(utility);
      for (const [other, otherGroup] of grouped) {
        if (other !== utility && otherGroup === group) {
          expect(cn(other, utility)).toBe(utility);
        }
      }
    },
  );

  it.each(
    Object.entries(UTILITY_GROUPS)
      .filter(([, group]) => group === null)
      .map(([utility]) => utility),
  )("keeps standalone @utility %s beside stock classes", (utility) => {
    const stock = [
      "inset-0",
      "p-2",
      "text-foreground",
      "bg-surface",
      "border-border",
      "shadow-sky-500",
      "rounded-lg",
    ];
    expect(cn(utility, ...stock)).toBe([utility, ...stock].join(" "));
  });

  it("keeps the results sheet's columns and an answer key's marks as they are", () => {
    expect(cn("results-split", "results-split-side", "answer-key", "p-2")).toBe(
      "results-split results-split-side answer-key p-2",
    );
  });
});
