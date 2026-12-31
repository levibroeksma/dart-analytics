import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  new URL("../../../src/styles/global.css", import.meta.url),
  "utf8",
);

function decl(name: string): string | undefined {
  return css.match(new RegExp(`^\\s*--${name}:\\s*([^;]+);`, "m"))?.[1].trim();
}

describe("brand colour tokens", () => {
  it("uses coral as the error hue", () => {
    expect(decl("error")).toBe("oklch(68% 0.15 30)");
    expect(decl("error-hover")).toBe("oklch(63% 0.15 30)");
    expect(decl("error-muted")).toBe("oklch(68% 0.15 30 / 0.12)");
    expect(decl("error-foreground")).toBe("oklch(96% 0.01 30)");
  });

  it("aliases missed to error", () => {
    expect(decl("missed")).toBe("var(--error)");
    expect(decl("missed-muted")).toBe("var(--error-muted)");
  });

  it.each([
    ["placeholder", "oklch(58% 0 0)"],
    ["muted", "oklch(65% 0 0)"],
    ["faint-foreground", "oklch(58% 0 0)"],
    ["chart-tick", "var(--muted)"],
    ["on-accent", "oklch(18% 0.06 245)"],
    ["accent-deep-blue", "oklch(44.3% 0.11 240.79)"],
    ["scrim", "oklch(0% 0 0 / 0.6)"],
    ["skeleton", "oklch(100% 0 0 / 0.12)"],
    ["color-skeleton", "var(--skeleton)"],
  ])("defines --%s", (name, value) => {
    expect(decl(name)).toBe(value);
  });

  it("defines the blue glass gradient", () => {
    expect(decl("gradient-blue-glass")).toMatch(
      /^linear-gradient\(\s*138deg,\s*oklch\(47% 0\.13 238 \/ 0\.95\) 22%,\s*oklch\(18% 0\.06 245 \/ 0\.95\) 82%\s*\)$/,
    );
  });

  it.each([
    ["color-placeholder", "var(--placeholder)"],
    ["color-accent-deep-blue", "var(--accent-deep-blue)"],
    ["color-scrim", "var(--scrim)"],
    ["background-image-blue-glass", "var(--gradient-blue-glass)"],
  ])("maps --%s in @theme", (name, value) => {
    expect(decl(name)).toBe(value);
  });

  it("vignette reads the deep-blue token", () => {
    expect(css).not.toMatch(/oklch\(44\.3% 0\.11 240\.79 \/ 0\.3\)/);
    expect(css).toMatch(
      /color-mix\(in oklab, var\(--accent-deep-blue\) 30%, transparent\)/,
    );
  });
});

describe("brand type scale", () => {
  it.each([
    ["hero", "4.5rem", "1", "-0.02em"],
    ["title", "1.625rem", "1.2", "0.02em"],
    ["value", "1.875rem", "1", "0"],
    ["stepper", "2rem", "1", "0"],
    ["overline", "0.6875rem", "1.2", "0.12em"],
    ["stat-label", "0.625rem", "1.3", "0.08em"],
    ["tile", "1.25rem", "1.2", "0"],
    ["card-title", "0.8125rem", "1.3", "0.06em"],
    ["control", "0.9375rem", "1.3", "0"],
    ["body-sm", "0.8125rem", "1.3", "0"],
    ["caption", "0.6875rem", "1.2", "0"],
    ["micro", "0.625rem", "1.2", "0"],
    ["key", "1.625rem", "1", "0"],
    ["key-label", "1.375rem", "1.2", "0.08em"],
    ["stat", "1.0625rem", "1", "0"],
    ["summary", "2.5rem", "1", "0"],
    ["summary-lg", "3.25rem", "1", "0"],
    [
      "numeral-1",
      "var(--numeral-1, clamp(2.5rem, 45cqw, 5.25rem))",
      "1",
      "-0.02em",
    ],
    ["numeral-2", "var(--numeral-2, clamp(2rem, 30cqw, 4rem))", "1", "-0.02em"],
    [
      "numeral-3",
      "var(--numeral-3, clamp(1.5rem, 18cqw, 2.875rem))",
      "1",
      "-0.02em",
    ],
    [
      "numeral-4",
      "var(--numeral-4, clamp(1.25rem, 15cqw, 2.875rem))",
      "1",
      "-0.02em",
    ],
    [
      "numeral-5",
      "var(--numeral-5, clamp(1.125rem, 11cqw, 2.875rem))",
      "1",
      "-0.02em",
    ],
    [
      "numeral-6",
      "var(--numeral-6, clamp(1rem, 10cqw, 2.875rem))",
      "1",
      "-0.02em",
    ],
    ["eyebrow", "0.625rem", "1.2", "0.12em"],
    ["eyebrow-lg", "0.75rem", "1.2", "0.14em"],
  ])("defines text-%s", (name, size, lh, ls) => {
    expect(decl(`text-${name}`)).toBe(size);
    expect(decl(`text-${name}--line-height`)).toBe(lh);
    expect(decl(`text-${name}--letter-spacing`)).toBe(ls);
  });

  it("has no text-button token (renamed to text-control, D451)", () => {
    expect(decl("text-button")).toBeUndefined();
  });
});

describe("base rules leave token bundles in charge", () => {
  const src = (rel: string) =>
    readFileSync(new URL(`../../../src/${rel}`, import.meta.url), "utf8");

  it.each(["h1", "h2", "h3", "h4"])(
    "%s sets letter-spacing directly, so a text-* bundle's tracking wins",
    (tag) => {
      const rule = css.match(new RegExp(`\\n  ${tag} \\{([^}]*)\\}`))?.[1];
      expect(rule).toBeDefined();
      expect(rule).not.toMatch(/@apply[^;]*tracking-wide/);
      expect(rule).toMatch(/letter-spacing: var\(--tracking-wide\);/);
    },
  );

  it.each([
    "components/layout/games/SinglePlayerDisplay.astro",
    "components/layout/games/SplitScoreboardHalf.astro",
  ])("%s numeral <p> pins leading-none over the base p leading", (rel) => {
    expect(src(rel)).toMatch(
      /<p\s+class="[^"]*\bleading-none\b[^"]*text-shadow-glow"/,
    );
  });

  it("StatTile is a 64px centred inset tile, value over label (Modals / Result Modals design)", () => {
    const tile = src("components/layout/games/StatTile.astro");
    expect(tile).toMatch(
      /class="inset-well flex h-16 min-w-0 flex-col-reverse items-center justify-center gap-2 rounded-xl px-3"/,
    );
    expect(tile).toMatch(
      /font-mono text-eyebrow font-semibold uppercase text-muted"/,
    );
    expect(tile.match(/font-display text-lg\/none/g)).toHaveLength(2);
  });

  it("SplitScoreboardHalf centres the active seat's name, score and route", () => {
    const half = src("components/layout/games/SplitScoreboardHalf.astro");
    expect(half).toMatch(
      /class="@container flex min-w-0 flex-col items-center justify-center gap-2 tablet:gap-3"/,
    );
    expect(half).toMatch(
      /class="flex min-w-0 flex-col items-center gap-2 tablet:gap-3"\s+data-seat-twin="name"/,
    );
    expect(half).not.toMatch(/self-start/);
  });

  it("SplitScoreboardHalf centres the waiting seat's name over its leg bars", () => {
    expect(src("components/layout/games/SplitScoreboardHalf.astro")).toMatch(
      /class="flex min-w-0 flex-col items-center gap-1\.5"\s+data-seat-twin="name"/,
    );
  });

  it("profile name leaves room for Michroma descenders under truncate", () => {
    expect(src("components/layout/profile/ProfileIdentity.astro")).toMatch(
      /truncate font-display text-lg\/snug/,
    );
  });

  it("profile name and stats line stand on dark glass, clear of the log-out button", () => {
    const row =
      src("components/layout/profile/ProfileIdentity.astro")
        .match(/<div\s+class="([^"]*)"\s+x-data="profileSnapshot\(\)"/)?.[1]
        .split(" ") ?? [];
    expect(row).toEqual(
      expect.arrayContaining([
        "glass-raised",
        "bg-black/60",
        "phone-wide:h-11",
        "phone-wide:mr-13",
      ]),
    );
  });

  it("InfoSection titles are 13px semibold sans on a 20px line (Game Setup design)", () => {
    const titles = [
      ...src("components/ui/InfoSection.astro").matchAll(
        /<h4[^>]*class="([^"]*)"/g,
      ),
    ].map((m) => m[1].split(" "));
    expect(titles).toHaveLength(1);
    for (const cls of titles) {
      expect(cls).toEqual(
        expect.arrayContaining([
          "font-sans",
          "text-body-sm/5",
          "font-semibold",
        ]),
      );
      expect(cls).not.toContain("tracking-wide");
    }
  });

  it("closed InfoSection shows only the title and a right chevron; the rules fold open", () => {
    const info = src("components/ui/InfoSection.astro");
    expect(info).toMatch(/":class": "expanded \? '' : '-rotate-90'"/);
    expect(info).toMatch(/x-show="expanded"\s+x-collapse\s+x-cloak/);
    expect(info).not.toMatch(/line-clamp/);
    expect(info).not.toMatch(/open\?:/);
  });

  it("the dashed IconBtn is a 35% white dashed ring", () => {
    expect(src("components/forms/IconBtn.astro")).toMatch(
      /dashed:\s*"border-3 border-white\/35 border-dashed bg-transparent text-foreground"/,
    );
  });
});

describe("brand radius and spacing", () => {
  it.each([
    ["radius-row", "0.875rem"],
    ["radius-key", "1.375rem"],
    ["radius-switch", "1.625rem"],
    ["radius-board", "1.75rem"],
    ["radius-sheet", "2rem"],
    ["spacing-hit", "2.75rem"],
    ["grid-template-columns-mirror", "minmax(0, 1fr) auto minmax(0, 1fr)"],
    ["grid-template-columns-scoreboard", "1.3fr 1fr"],
    ["nav-bottom", "max(0.5rem, calc(env(safe-area-inset-bottom) - 0.5rem))"],
    ["nav-clearance", "5.5rem"],
  ])("defines --%s", (name, value) => {
    expect(decl(name)).toBe(value);
  });
});

describe("design-system tokens (design sync, tokens area)", () => {
  const tokenBlock = (opener: string) => {
    const start = css.indexOf(`${opener} {`);
    return css.slice(start, css.indexOf("\n}", start) + 2);
  };

  it.each([":root", "@theme inline"])("%s holds no px values", (opener) => {
    expect(tokenBlock(opener)).not.toMatch(/\d px|\dpx\b/);
  });

  it.each([
    ["space-1", "0.25rem"],
    ["space-6", "1.75rem"],
    ["hit", "2.75rem"],
    ["screen-width", "24.375rem"],
    ["glass-blur", "blur(0.5rem)"],
    ["hairline", "0.0625rem solid oklch(100% 0 0 / 0.08)"],
    ["type-hero", "400 4.5rem/1 var(--font-display)"],
    ["tracking-overline", "0.14em"],
    ["dur-sheet", "200ms"],
    ["inset-bg", "oklch(0% 0 0 / 0.35)"],
    ["progress-done", "var(--accent)"],
  ])("defines --%s", (name, value) => {
    expect(decl(name)).toBe(value);
  });

  it.each([
    ["radius-pill", "624.9375rem"],
    ["radius-card", "1.25rem"],
    ["radius-tile", "1rem"],
    ["radius-inlay", "0.875rem"],
    ["radius-button", "0.75rem"],
  ])("maps --%s in @theme", (name, value) => {
    expect(tokenBlock("@theme inline")).toContain(`--${name}: ${value};`);
  });

  it.each([
    ["title-foreground", "var(--foreground)"],
    ["body-foreground", "var(--muted)"],
    ["caption-foreground", "var(--muted-foreground)"],
    ["accent-text-foreground", "var(--accent-bright)"],
  ])(
    "names the colour alias --%s outside the text-* size namespace",
    (name, value) => {
      expect(decl(name)).toBe(value);
    },
  );

  it("defines the skeleton pulse keyframes", () => {
    expect(css).toMatch(
      /@keyframes skpulse\s*\{\s*0%,\s*100%\s*\{\s*opacity: 0\.45;?\s*\}\s*50%\s*\{\s*opacity: 1;?\s*\}\s*\}/,
    );
  });
});

function block(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`${selector} not found`);
  return css.slice(start, css.indexOf("\n}", start) + 2);
}

describe("design sync components batch (#1230)", () => {
  it.each([
    ["color-saving", "var(--saving)"],
    ["color-saved", "var(--saved)"],
    ["color-dim-foreground", "var(--dim-foreground)"],
    ["color-progress-todo", "var(--progress-todo)"],
    ["animate-skpulse", "skpulse 1.4s ease-in-out infinite"],
    ["container-sheet", "24.375rem"],
    ["error-tint", "oklch(68% 0.15 30 / 0.08)"],
  ])("defines --%s", (name, value) => {
    expect(decl(name)).toBe(value);
  });

  it("btn-press-ring adds the press ring to the muted inlay while pressed", () => {
    expect(block("@utility btn-press-ring")).toMatch(
      /&:active:not\(:disabled\) \{\s*box-shadow:\s*var\(--inset-muted-shadow\),\s*var\(--press-ring\);/,
    );
  });

  it("btn-press-glow brightens raised glass while pressed", () => {
    expect(block("@utility btn-press-glow")).toMatch(
      /&:active:not\(:disabled\) \{\s*filter: brightness\(1\.15\);/,
    );
  });

  it("input is an inset well with the focus ring, a coral error tint and a muted disabled state", () => {
    expect(css).toMatch(
      /\.input \{\s*background: var\(--inset-bg\);\s*box-shadow: var\(--inset-shadow\);/,
    );
    expect(css).toMatch(
      /\.input:focus \{\s*box-shadow:\s*var\(--inset-shadow\),\s*var\(--focus-ring\);/,
    );
    expect(css).toMatch(
      /\.input-error,\s*\.input-error:focus \{\s*background: var\(--error-tint\);\s*box-shadow:\s*var\(--inset-shadow\),\s*var\(--error-ring\);/,
    );
    expect(css).toMatch(
      /\.input:disabled \{\s*background: var\(--inset-muted-bg\);[^}]*opacity: 0\.6;/,
    );
  });
});

describe("brand surfaces", () => {
  it("glass has no drop shadow", () => {
    expect(block("@utility glass")).not.toMatch(/shadow-sm/);
  });

  it("glass-button-lg is the raised material with the large shadow and 8px blur", () => {
    const b = block("@utility glass-button-lg");
    expect(b).toMatch(/background: var\(--raised-bg\);/);
    expect(b).toMatch(/border-top: var\(--raised-edge-top\);/);
    expect(b).toMatch(/border-bottom: var\(--raised-edge-bottom\);/);
    expect(b).toMatch(/box-shadow: var\(--raised-shadow-lg\);/);
    expect(b).toMatch(/backdrop-filter: var\(--glass-blur\);/);
  });

  it.each([
    "@utility glass-blue",
    "@utility glass-info",
    "@utility inset-well",
    "@utility inset-well-muted",
    "@utility glass-sheet",
  ])("defines %s", (selector) => {
    expect(() => block(selector)).not.toThrow();
  });

  it("glass-blue and accent-orb read the gradient token", () => {
    expect(block("@utility glass-blue")).toMatch(
      /var\(--gradient-blue-glass\)/,
    );
    expect(css).toMatch(
      /\.accent-orb \{\s*background: var\(--gradient-blue-glass\);/,
    );
  });

  it("inset-well is black 35% with inner shadow", () => {
    const b = block("@utility inset-well");
    expect(b).toMatch(/background: var\(--inset-bg\);/);
    expect(b).toMatch(/box-shadow: var\(--inset-shadow\);/);
    expect(decl("inset-bg")).toBe("oklch(0% 0 0 / 0.35)");
    expect(decl("inset-shadow")).toBe(
      "inset 0 0.0625rem 0.125rem oklch(0% 0 0 / 0.4)",
    );
  });

  it("inset-well has no backdrop blur, so it stays dark inside a blurred glass parent", () => {
    expect(block("@utility inset-well")).not.toMatch(/backdrop-blur/);
  });

  it("inset-well-muted is black 20%", () => {
    expect(block("@utility inset-well-muted")).toMatch(
      /background: var\(--inset-muted-bg\);/,
    );
    expect(decl("inset-muted-bg")).toBe("oklch(0% 0 0 / 0.2)");
  });

  it("glass-sheet uses the sheet radius and 16px blur", () => {
    const b = block("@utility glass-sheet");
    expect(b).toMatch(/rounded-sheet/);
    expect(b).toMatch(/backdrop-blur-lg/);
  });

  it("field-inset rests on inset-well, blurs what is behind it and keeps its focus ring", () => {
    expect(css).toMatch(
      /\.field-inset \{\s*@apply inset-well backdrop-blur-sm;\s*\}/,
    );
    expect(css).toMatch(/\.field-inset:focus \{/);
  });

  it.each([
    "@utility border-medium",
    "@utility pt-safe",
    "@utility pb-safe",
    "@utility bottom-nav",
    "@utility bottom-above-nav",
    "@utility pb-nav",
    "@utility input-number-plain",
  ])("defines %s", (selector) => {
    expect(() => block(selector)).not.toThrow();
  });

  it("seat layers fade on the turn timing: out fast, in late", () => {
    expect(block("@utility seat-layer-out")).toMatch(
      /transition: opacity 150ms ease/,
    );
    expect(block("@utility seat-layer-in")).toMatch(
      /transition: opacity 250ms ease 275ms/,
    );
    expect(block("@utility seat-glow")).toMatch(
      /transition: opacity 500ms ease/,
    );
  });

  it("seat panel holds the published full seat height", () => {
    expect(block("@utility seat-panel")).toMatch(
      /height: var\(--seat-full, 100%\)/,
    );
  });

  it.each(["seat-layer-out", "seat-layer-in", "seat-glow"])(
    "%s drops its transition under reduced motion",
    (name) => {
      expect(block(`@utility ${name}`)).toMatch(
        /prefers-reduced-motion: reduce\)\s*\{\s*transition: none/,
      );
    },
  );

  it("deck card carries the study's step timings", () => {
    const card = block("@utility deck-card");
    expect(card).toMatch(/--deck-out-duration: 440ms/);
    expect(card).toMatch(
      /--deck-out-ease: cubic-bezier\(0\.55, 0, 0\.75, 0\.35\)/,
    );
    expect(card).toMatch(/--deck-rise-duration: 460ms/);
    expect(card).toMatch(/--deck-rise-delay: 60ms/);
    expect(card).toMatch(/--deck-return-duration: 500ms/);
    expect(card).toMatch(/--deck-ease: cubic-bezier\(0\.2, 0\.8, 0\.2, 1\)/);
    expect(card).toMatch(/transform-origin: 50% 100%/);
  });

  it.each([
    ["deck-depth-0", "0rem", "1", "0"],
    ["deck-depth-1", "0.5rem", "0.933", "0.6"],
    ["deck-depth-2", "1rem", "0.866", "0.8"],
  ])("%s sets offset %s, scale %s, tint %s", (name, y, scale, tint) => {
    const depth = block(`@utility ${name}`);
    expect(depth).toContain(`--deck-y: ${y};`);
    expect(depth).toContain(`--deck-scale: ${scale};`);
    expect(depth).toContain(`--deck-tint: ${tint};`);
  });

  it.each(["deck-rest", "deck-entering", "deck-leaving", "deck-exiting"])(
    "%s falls back to an opacity fade under reduced motion",
    (name) => {
      expect(block(`@utility ${name}`)).toMatch(
        /prefers-reduced-motion: reduce\)\s*\{\s*transition: opacity var\(--deck-fade-duration\) linear/,
      );
    },
  );
});

function oklchContrast(a: string, b: string): number {
  const luminance = (value: string): number => {
    const m = value.match(/oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)/);
    if (!m) throw new Error(`not an opaque oklch: ${value}`);
    const L = Number(m[1]) / 100;
    const C = Number(m[2]);
    const h = (Number(m[3]) * Math.PI) / 180;
    const A = C * Math.cos(h);
    const B = C * Math.sin(h);
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const mm = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    const clamp = (x: number) => Math.min(Math.max(x, 0), 1);
    const r = clamp(4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s);
    const g = clamp(-1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s);
    const bl = clamp(-0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s);
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (hi + 0.05) / (lo + 0.05);
}

describe("solid error fill", () => {
  const button = readFileSync(
    new URL("../../../src/components/forms/Button.astro", import.meta.url),
    "utf8",
  );
  const iconBtn = readFileSync(
    new URL("../../../src/components/forms/IconBtn.astro", import.meta.url),
    "utf8",
  );

  it.each(["error-strong", "error-strong-hover"])(
    "--%s keeps error-foreground at AA (4.5:1)",
    (name) => {
      const fill = decl(name);
      const text = decl("error-foreground");
      if (!fill || !text)
        throw new Error(`missing --${name} or --error-foreground`);
      expect(oklchContrast(fill, text)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("Button and IconBtn error variants fill with error-strong", () => {
    expect(button).toMatch(
      /error: "bg-error-strong text-error-foreground btn-error"/,
    );
    expect(iconBtn).toMatch(
      /error:\s*"border-3 border-transparent bg-error-strong text-error-foreground btn-error"/,
    );
  });
});

describe("sheet motion", () => {
  it("defines the sheet entrance animation on the ease-out curve", () => {
    expect(decl("animate-sheet-in")).toBe("sheet-in 300ms var(--ease-out)");
  });

  it("slides the sheet up from fully below the viewport edge", () => {
    expect(css).toMatch(
      /@keyframes sheet-in\s*\{\s*from\s*\{\s*transform:\s*translateY\(calc\(100% \+ 1\.75rem \+ env\(safe-area-inset-bottom\)\)\);\s*\}\s*\}/,
    );
  });
});

describe("inset field autofill", () => {
  it("keeps foreground text and the inset well over browser autofill", () => {
    const rule = css.match(
      /\.field-inset:-webkit-autofill,[^{]*\{([^}]*)\}/,
    )?.[1];
    expect(rule).toContain("-webkit-text-fill-color: var(--foreground);");
    expect(rule).toMatch(/transition:\s*background-color\s+\d{4,}s/);
  });
});

describe("hero glow", () => {
  it("tints the hero text glow with the accent", () => {
    expect(decl("text-shadow-glow")).toBe(
      "0 0.25rem 1.875rem oklch(68.5% 0.169 237.323 / 0.35)",
    );
  });
});

describe("login surfaces", () => {
  it("defines the card drop shadow", () => {
    expect(decl("shadow-card")).toBe("0 1.5rem 3.75rem oklch(0% 0 0 / 0.4)");
  });

  it("draws a coral inset ring on an errored inset field", () => {
    expect(css).toMatch(
      /\.field-inset-error \{\s*box-shadow: var\(--field-error-ring\);\s*\}/,
    );
    const line = (ring: string) => ring.replace(/oklch\([\d.% ]+/g, "oklch(");
    expect(decl("field-error-ring")).toContain(
      "inset 0 0 0 0.0625rem oklch(68% 0.15 30)",
    );
    expect(line(decl("field-error-ring")!)).toBe(
      line(decl("field-focus-ring")!),
    );
  });

  it("keeps the focus ring above the error ring", () => {
    expect(css.indexOf(".field-inset-error {")).toBeGreaterThan(-1);
    expect(css).not.toMatch(/\.field-inset-error:focus/);
  });
});

describe("component classes read the tokens (#1644)", () => {
  it("global.css holds no px length at all", () => {
    expect(css.match(/^.*\dpx\b.*$/gm)).toBeNull();
  });

  it.each([
    [".mode-pill", ["tint-bg", "tint-edge-top", "tint-edge-bottom"]],
    [".home-day-today", ["today-bg", "today-shadow"]],
    [".field-inset:focus", ["inset-bg", "field-focus-ring"]],
    [".field-inset-error", ["field-error-ring"]],
    [".field-inset-focus", ["field-focus-ring"]],
    [".catalog-card", ["hairline", "glass-bg"]],
    [".catalog-well", ["inset-bg", "inset-shadow"]],
  ])("%s reads its design tokens", (selector, tokens) => {
    const rule = css.slice(css.indexOf(`\n  ${selector} {`));
    for (const token of tokens)
      expect(rule.slice(0, rule.indexOf("}"))).toContain(`var(--${token})`);
  });
});

describe("utility rules read the tokens (#1134)", () => {
  const utilities = [...css.matchAll(/^@utility ([\w-]+) \{\n[^]*?\n\}/gm)];

  it.each(utilities.map((m) => [m[1], m[0]]))("%s holds no px value", (_, b) =>
    expect(b).not.toMatch(/\dpx\b/),
  );

  it.each([
    ["glass", ["glass-bg"]],
    ["glass-raised", ["glass-bg"]],
    ["glass-sheet", ["glass-bg", "sheet-shadow"]],
    [
      "glass-button",
      ["raised-bg", "raised-edge-top", "raised-edge-bottom", "raised-shadow"],
    ],
    ["glass-info", ["info-bg", "info-edge-top", "info-edge-bottom"]],
    ["inset-well-muted", ["inset-muted-bg", "inset-muted-shadow"]],
    ["setting-badge", ["setting-badge-bg"]],
    ["slider-fill", ["slider-fill"]],
    ["slider-thumb", ["slider-thumb-shadow"]],
    ["slider-bubble", ["tint-bg", "tint-edge-bottom"]],
    ["slide-thumb", ["slide-thumb-bg", "slide-thumb-glow"]],
    ["slide-fill", ["slide-fill"]],
    ["start-bar-fade", ["start-bar-fade"]],
    ["starter-winner", ["active-glow"]],
    ["key-press", ["press-ring", "inset-shadow", "dur-press"]],
    ["next-dart-ring", ["inset-bg"]],
    ["target-key-ring", ["inset-bg", "inset-shadow"]],
  ])("%s reads its tokens", (name, tokens) => {
    const b = block(`@utility ${name}`);
    for (const token of tokens) expect(b).toContain(`var(--${token})`);
  });
});

describe("game play surfaces", () => {
  it.each([
    "@utility glass-active-seat",
    "@utility input-well",
    "@utility key-press",
    "@utility next-dart-ring",
    "@utility target-key-ring",
    "@utility pip-on",
    "@utility board-dim",
    "@utility glass-pill",
  ])("defines %s", (selector) => {
    expect(() => block(selector)).not.toThrow();
  });

  it("tints the active seat card accent 18% to 4% with a glow, on top of the card's own glass", () => {
    const b = block("@utility glass-active-seat");
    expect(b).toMatch(
      /color-mix\(in oklab, var\(--accent\) 18%, transparent\)/,
    );
    expect(b).toMatch(/color-mix\(in oklab, var\(--accent\) 4%, transparent\)/);
    // The seat card is already `glass`: the overlay adds no second wash,
    // border or nested backdrop blur (D228).
    expect(b).not.toMatch(/radial-gradient/);
    expect(b).not.toMatch(/border-white\/25/);
    expect(b).not.toMatch(/backdrop-blur/);
    expect(b).toMatch(/box-shadow: var\(--active-glow\);/);
    expect(decl("active-glow")).toBe(
      "0 0 1.125rem 0.125rem oklch(68.5% 0.169 237.323 / 0.3)",
    );
  });

  it("input-well is a glass board-radius well that fills the column", () => {
    expect(block("@utility input-well")).toMatch(
      /@apply glass rounded-board flex-1 min-h-0 gap-2 p-2\.5;/,
    );
  });

  it("key-press rings the key in accent on :active, with no scale", () => {
    const b = block("@utility key-press");
    expect(b).toMatch(
      /transition: box-shadow var\(--dur-press\) var\(--ease-out\)/,
    );
    expect(b).toMatch(/&:active:not\(:disabled\)/);
    expect(b).toMatch(/var\(--press-ring\)/);
    expect(decl("press-ring")).toBe(
      "inset 0 0 0 0.0625rem oklch(68.5% 0.169 237.323 / 0.6)",
    );
    expect(b).not.toMatch(/scale/);
  });

  it("next-dart-ring is an accent/70 inset ring with an accent/30 glow on a well", () => {
    const b = block("@utility next-dart-ring");
    expect(b).toMatch(/background: var\(--inset-bg\);/);
    expect(b).toMatch(
      /inset 0 0 0 0\.0625rem color-mix\(in oklab, var\(--accent\) 70%, transparent\)/,
    );
    expect(b).toMatch(
      /0 0 0\.375rem color-mix\(in oklab, var\(--accent\) 30%, transparent\)/,
    );
  });

  it("target-key-ring keeps the accent ring but drops the glow", () => {
    const b = block("@utility target-key-ring");
    expect(b).toMatch(
      /inset 0 0 0 0\.0625rem color-mix\(in oklab, var\(--accent\) 70%, transparent\)/,
    );
    expect(b).not.toMatch(/0 0 10px/);
  });

  it("glass-pill is the glass-button wash over a dark base, blurred", () => {
    const b = block("@utility glass-pill");
    expect(b).toMatch(/var\(--raised-bg\),\s*oklch\(4% 0\.01 245 \/ 0\.6\)/);
    expect(b).toMatch(/border-top: var\(--raised-edge-top\);/);
    expect(b).toMatch(/border-bottom: var\(--raised-edge-bottom\);/);
    expect(b).toMatch(
      /box-shadow: 0 0\.125rem 0\.5rem oklch\(0% 0 0 \/ 0\.35\)/,
    );
    expect(b).toMatch(/backdrop-blur-sm/);
  });

  it("pip-on is accent with an accent/40 glow", () => {
    const b = block("@utility pip-on");
    expect(b).toMatch(/background: var\(--accent\)/);
    expect(b).toMatch(
      /box-shadow:\s*0 0 0\.375rem color-mix\(in oklab, var\(--accent\) 40%, transparent\)/,
    );
  });

  it("board-dim desaturates and darkens the board", () => {
    expect(block("@utility board-dim")).toMatch(
      /filter: saturate\(0\.55\) brightness\(0\.75\)/,
    );
  });

  it("defines the magnifier drop shadow", () => {
    expect(decl("shadow-magnifier")).toBe(
      "0 0.5rem 1.5rem oklch(0% 0 0 / 0.6)",
    );
  });
});

describe("dart motion", () => {
  it.each([
    [
      "animate-reticle-aim",
      "reticle-aim 600ms cubic-bezier(0.3, 1.4, 0.5, 1) both",
    ],
    [
      "animate-dart-fly",
      "dart-fly 240ms cubic-bezier(0.55, 0, 0.9, 0.55) both",
    ],
    [
      "animate-dart-stick",
      "dart-stick 300ms cubic-bezier(0.3, 1.6, 0.5, 1) both",
    ],
    ["animate-dart-ripple", "dart-ripple 500ms ease-out both"],
  ])("%s is %s", (token, value) => {
    expect(decl(token)).toBe(value);
  });

  it("flies the dart in from its board-relative start at 2.6x", () => {
    expect(css).toMatch(
      /@keyframes dart-fly\s*\{\s*from\s*\{\s*transform: translate\(-50%, -50%\) translate\(var\(--fly-x\), var\(--fly-y\)\)\s+scale\(2\.6\);/,
    );
  });

  it("ripples from 0.5 to 3.2 while fading from 0.9", () => {
    expect(css).toMatch(
      /@keyframes dart-ripple\s*\{\s*from\s*\{\s*opacity: 0\.9;\s*transform: translate\(-50%, -50%\) scale\(0\.5\);\s*\}\s*to\s*\{\s*opacity: 0;\s*transform: translate\(-50%, -50%\) scale\(3\.2\);/,
    );
  });
});

describe("starter motion", () => {
  it("flips the coin over 1500ms on the flip curve, faces back to back", () => {
    const body = block("@utility coin-body");
    expect(body).toMatch(/transform-style: preserve-3d/);
    expect(body).toMatch(
      /transition: transform 1500ms cubic-bezier\(0\.2, 0\.55, 0\.35, 1\)/,
    );
    expect(block("@utility coin-face")).toMatch(/backface-visibility: hidden/);
    expect(block("@utility coin-back")).toMatch(/transform: rotateX\(180deg\)/);
  });

  it("rises 6rem at 1.18x and falls back over 750ms each", () => {
    const up = block("@utility coin-up");
    expect(up).toMatch(/transform: translateY\(-6rem\) scale\(1\.18\)/);
    expect(up).toMatch(/750ms cubic-bezier\(0\.2, 0\.7, 0\.4, 1\)/);
    const down = block("@utility coin-down");
    expect(down).toMatch(/transform: translateY\(0\) scale\(1\)/);
    expect(down).toMatch(/750ms cubic-bezier\(0\.6, 0, 0\.85, 0\.45\)/);
  });

  it("shrinks the shadow to 0.45 at 0.35 opacity at the peak", () => {
    expect(block("@utility coin-shadow-up")).toMatch(
      /opacity: 0\.35;\s*transform: scale\(0\.45\)/,
    );
  });

  it("opens bull rings over 700ms, the second 250ms later", () => {
    expect(block("@utility bull-ring")).toMatch(
      /width 700ms cubic-bezier\(0\.2, 0\.8, 0\.2, 1\)/,
    );
    expect(block("@utility bull-ring-late")).toMatch(/transition-delay: 250ms/);
  });

  it("lights the starter's card over 400ms", () => {
    expect(block("@utility starter-win")).toMatch(
      /transition:\s*background 400ms ease,\s*box-shadow 400ms ease,\s*color 400ms ease/,
    );
  });

  it("crops the board to the trebles: 191.3% centred", () => {
    const crop = block("@utility bull-crop-board");
    expect(crop).toMatch(/inset: -45\.65%/);
  });
});

describe("glass play symbol tokens", () => {
  it.each([
    ["play-glass-fill-top", "oklch(100% 0 0 / 0.3)"],
    ["play-glass-fill-bottom", "oklch(100% 0 0 / 0.12)"],
    ["play-glass-edge-top", "oklch(100% 0 0 / 0.7)"],
    ["play-glass-edge-mid", "oklch(100% 0 0 / 0.1)"],
    ["play-glass-edge-bottom", "oklch(100% 0 0 / 0.35)"],
    [
      "play-glass-shadow",
      "drop-shadow(0 0.375rem 0.625rem oklch(0% 0 0 / 0.6))",
    ],
  ])("--%s is %s", (name, value) => expect(decl(name)).toBe(value));
});

describe("statistics skeletons", () => {
  const dir = new URL(
    "../../../src/components/layout/games/statistics/",
    import.meta.url,
  );
  const files = readdirSync(dir).filter((f) => f.endsWith(".astro"));

  it.each(files)(
    "%s pulses in the design's bg-skeleton fill, not muted-foreground",
    (f) => {
      const source = readFileSync(new URL(f, dir), "utf8");
      expect(source).not.toMatch(/bg-muted-foreground\/80/);
    },
  );
});

/**
 * Some browsers give `transparent` a hue of 0 when mixing in oklch, which
 * swings accent blue towards purple. Oklab has no hue to swing (#1690).
 */
describe("mixes with transparent", () => {
  it("never mix in oklch", () =>
    expect(
      css.match(
        /color-mix\(\s*in oklch,\s*var\([^)]*\)\s*\d+%,\s*transparent\s*\)/g,
      ) ?? [],
    ).toEqual([]));
});
