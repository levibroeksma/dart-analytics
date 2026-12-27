// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { growingCard } from "@lib/ui/growing-card.data";

type Box = { top: number; left: number; width: number; height: number };

function withRect(el: HTMLElement, box: Box) {
  el.getBoundingClientRect = () =>
    ({
      ...box,
      right: box.left + box.width,
      bottom: box.top + box.height,
    }) as DOMRect;
  return el;
}

function setup() {
  const card = withRect(document.createElement("div"), {
    top: 200,
    left: 16,
    width: 300,
    height: 80,
  });
  const slot = withRect(document.createElement("div"), {
    top: 120,
    left: 16,
    width: 300,
    height: 80,
  });
  const dispatched: string[] = [];
  const ctx = Object.assign(growingCard(), {
    $refs: { card, slot },
    $dispatch: (name: string) => void dispatched.push(name),
    $nextTick: (callback: () => void) => callback(),
  });
  return { ctx, card, slot, dispatched };
}

function transitionEnd(propertyName: string) {
  return { propertyName } as TransitionEvent;
}

/** `matchMedia` answers `tablet` to every query. */
function stubTablet(tablet: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: tablet }));
}

afterEach(() => vi.unstubAllGlobals());

describe("growingCard", () => {
  let card: HTMLElement;
  let slot: HTMLElement;
  let ctx: ReturnType<typeof setup>["ctx"];
  let dispatched: string[];

  beforeEach(() => {
    stubTablet(false);
    ({ ctx, card, slot, dispatched } = setup());
  });

  it("starts closed", () => {
    expect(ctx.open).toBe(false);
  });

  it("pins the card at its current box before growing", () => {
    let pinned: Partial<CSSStyleDeclaration> = {};
    Object.defineProperty(card, "offsetWidth", {
      get: () => {
        const { position, top, left, width, height } = card.style;
        pinned = { position, top, left, width, height };
        return 300;
      },
    });

    ctx.expand();

    expect(pinned).toEqual({
      position: "fixed",
      top: "200px",
      left: "16px",
      width: "300px",
      height: "80px",
    });
  });

  it("grows the card to the viewport inset by 1rem, clear of the safe area, and opens", () => {
    ctx.expand();

    expect(ctx.open).toBe(true);
    expect(card.style.position).toBe("fixed");
    expect(card.style.zIndex).toBe("50");
    expect(card.style.top).toBe("calc(env(safe-area-inset-top) + 1rem)");
    expect(card.style.left).toBe("max(1rem, env(safe-area-inset-left))");
    expect(card.style.width).toBe(
      "calc(100vw - max(1rem, env(safe-area-inset-left)) - max(1rem, env(safe-area-inset-right)))",
    );
    expect(card.style.height).toBe(
      "calc(100dvh - env(safe-area-inset-top) - 2rem)",
    );
  });

  it("locks the slot height so the page does not shift", () => {
    ctx.expand();

    expect(slot.style.height).toBe("80px");
  });

  it("shrinks the card back to the slot box and closes", () => {
    ctx.expand();
    ctx.collapse();

    expect(ctx.open).toBe(false);
    expect(card.style.top).toBe("120px");
    expect(card.style.left).toBe("16px");
    expect(card.style.width).toBe("300px");
    expect(card.style.height).toBe("80px");
  });

  it("returns the card to the flow once the close transition ends", () => {
    ctx.expand();
    ctx.collapse();
    ctx.settle(transitionEnd("height"));

    expect(card.getAttribute("style")).toBeNull();
    expect(slot.style.height).toBe("");
  });

  it("keeps the card pinned when a transition ends while open", () => {
    ctx.expand();
    ctx.settle(transitionEnd("height"));

    expect(card.style.position).toBe("fixed");
    expect(slot.style.height).toBe("80px");
  });

  it("waits for the height transition before settling", () => {
    ctx.expand();
    ctx.collapse();
    ctx.settle(transitionEnd("top"));

    expect(card.style.position).toBe("fixed");
    expect(slot.style.height).toBe("80px");
  });

  it("announces the expansion with an expand event", () => {
    ctx.expand();

    expect(dispatched).toEqual(["expand"]);
  });

  it("ignores expand while already open", () => {
    ctx.expand();
    ctx.expand();

    expect(dispatched).toEqual(["expand"]);
  });
});

describe("growingCard on a tablet", () => {
  let card: HTMLElement;
  let ctx: ReturnType<typeof setup>["ctx"];

  beforeEach(() => {
    stubTablet(true);
    ({ ctx, card } = setup());
    Object.defineProperty(card, "offsetHeight", { value: 640 });
    ctx.expand();
  });

  it("grows to a window in the middle of the screen, as high as its content", () => {
    expect(ctx.open).toBe(true);
    expect(card.style.top).toBe("50dvh");
    expect(card.style.left).toBe("50vw");
    expect(card.style.translate).toBe("-50% -50%");
    expect(card.style.height).toBe("640px");
  });

  it("lets the height follow the content once open", () => {
    ctx.settle(transitionEnd("height"));

    expect(card.style.height).toBe("var(--window-height, auto)");
    expect(card.style.position).toBe("fixed");
  });

  it("shrinks back to the slot box", () => {
    ctx.collapse();

    expect(ctx.open).toBe(false);
    expect(card.style.translate).toBe("0px");
    expect(card.style.top).toBe("120px");
    expect(card.style.height).toBe("80px");
  });
});
