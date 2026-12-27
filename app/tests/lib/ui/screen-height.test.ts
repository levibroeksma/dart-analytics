import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  fileURLToPath(new URL("../../../src/styles/global.css", import.meta.url)),
  "utf8",
).replace(/\s+/g, " ");

describe("screen height", () => {
  it("stops above the browser's bar in a browser tab", () => {
    expect(css).toMatch(/:root \{[^}]*--screen-height: 100dvh;/);
  });

  it("fills the whole screen in the home screen app", () => {
    expect(css).toMatch(
      /@media \(display-mode: standalone\) \{ :root \{ --screen-height: 100lvh; \} \}/,
    );
  });

  it.each(["html", "body"])("sizes %s with it", (element) => {
    expect(css).toMatch(
      new RegExp(
        ` ${element} \\{[^}]*height: var\\(--screen-height\\); max-height: var\\(--screen-height\\);`,
      ),
    );
    expect(css).not.toMatch(/\bh-lvh\b/);
  });
});
