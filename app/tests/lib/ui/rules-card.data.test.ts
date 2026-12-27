import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PHONE_WIDE_QUERY } from "@lib/ui/phone-wide";
import { TABLET_QUERY } from "@lib/ui/tablet-layout";
import { rulesCard } from "@lib/ui/rules-card.data";

type Listener = (event: { matches: boolean }) => void;

function stubPhone(matches: boolean, tablet = false) {
  const listeners = new Set<Listener>();
  const matchMedia = vi.fn((query: string) => ({
    matches: query === TABLET_QUERY ? tablet : matches,
    addEventListener: (_: string, listener: Listener) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) =>
      listeners.delete(listener),
  }));
  vi.stubGlobal("matchMedia", matchMedia);
  return {
    matchMedia,
    listeners,
    turn: (wide: boolean) =>
      listeners.forEach((listener) => listener({ matches: wide })),
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("rulesCard", () => {
  it("starts closed in portrait and open on a phone on its side", () => {
    const { matchMedia } = stubPhone(false);
    expect(rulesCard().expanded).toBe(false);
    expect(matchMedia).toHaveBeenCalledWith(PHONE_WIDE_QUERY);
    stubPhone(true);
    expect(rulesCard().expanded).toBe(true);
  });

  it("starts closed without matchMedia", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(rulesCard().expanded).toBe(false);
  });

  it("folds and opens with a tap", () => {
    stubPhone(true);
    const card = rulesCard();
    card.toggle();
    expect(card.expanded).toBe(false);
    card.toggle();
    expect(card.expanded).toBe(true);
  });

  it("is open on a tablet, and stays open", () => {
    stubPhone(false, true);
    const card = rulesCard();
    expect(card.expanded).toBe(true);
    card.toggle();
    expect(card.expanded).toBe(true);
  });

  it("follows the phone when it turns, until the card is gone", () => {
    const phone = stubPhone(false);
    const card = rulesCard();
    card.init();
    phone.turn(true);
    expect(card.expanded).toBe(true);
    phone.turn(false);
    expect(card.expanded).toBe(false);
    card.destroy();
    expect(phone.listeners.size).toBe(0);
  });

  it("uses the same condition as the phone-wide classes", () => {
    const css = readFileSync(
      new URL("../../../src/styles/global.css", import.meta.url),
      "utf8",
    );
    expect(css).toContain(
      `@custom-variant phone-wide {\n  @media ${PHONE_WIDE_QUERY} {`,
    );
  });
});
