// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { selectMenu } from "@lib/ui/select-menu.data";

const WINDOW_HEIGHT = 800;

/** A menu whose closed bar is 48 px high at `top`, with a list of `listHeight`. */
function setup({ top = 100, listHeight = 200 } = {}) {
  const menu = document.createElement("div");
  const list = document.createElement("div");
  menu.append(list);
  document.body.append(menu);
  menu.getBoundingClientRect = () =>
    ({ top, bottom: top + 48, left: 24, width: 300 }) as DOMRect;
  Object.defineProperty(list, "offsetHeight", { value: listHeight });
  const showPopover = vi.fn();
  const hidePopover = vi.fn();
  Object.assign(menu, { showPopover, hidePopover });
  const ctx = Object.assign(selectMenu([{ value: 1, label: "One" }]), {
    $refs: { menu, list },
  });
  return { ctx, menu, list, showPopover, hidePopover };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("innerHeight", WINDOW_HEIGHT);
  document.documentElement.style.fontSize = "16px";
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe("selectMenu", () => {
  it("starts closed with the options it was given", () => {
    const { ctx } = setup();
    expect(ctx.open).toBe(false);
    expect(ctx.fixedOptions).toEqual([{ value: 1, label: "One" }]);
  });

  it("opens in the top layer, over its place in the page", () => {
    const { ctx, menu, showPopover } = setup();
    ctx.toggleMenu();
    expect(ctx.open).toBe(true);
    expect(menu.getAttribute("popover")).toBe("manual");
    expect(showPopover).toHaveBeenCalledOnce();
    expect(menu.style.position).toBe("fixed");
    expect(menu.style.top).toBe("100px");
    expect(menu.style.left).toBe("24px");
    expect(menu.style.width).toBe("300px");
  });

  it("caps the list at the room below, so its last options stay reachable (#1600)", () => {
    const { ctx, menu, list } = setup({ top: 100, listHeight: 900 });
    ctx.toggleMenu();
    expect(menu.hasAttribute("data-up")).toBe(false);
    expect(list.style.maxHeight).toBe("min(60dvh, 628px)");
  });

  it("opens upward when the list only fits above", () => {
    const { ctx, menu, list } = setup({ top: 700, listHeight: 200 });
    ctx.toggleMenu();
    expect(menu.hasAttribute("data-up")).toBe(true);
    expect(menu.style.top).toBe("748px");
    expect(menu.style.translate).toBe("0px -100%");
    expect(list.style.maxHeight).toBe("min(60dvh, 676px)");
  });

  it("stays on top until it has collapsed, then returns to the page", () => {
    const { ctx, menu, list, hidePopover } = setup();
    ctx.toggleMenu();
    ctx.toggleMenu();
    expect(ctx.open).toBe(false);
    vi.advanceTimersByTime(250);
    expect(hidePopover).not.toHaveBeenCalled();
    vi.advanceTimersByTime(50);
    expect(hidePopover).toHaveBeenCalledOnce();
    expect(menu.hasAttribute("popover")).toBe(false);
    expect(menu.hasAttribute("style")).toBe(false);
    expect(list.style.maxHeight).toBe("");
  });

  it("stays open when it is opened again while it collapses", () => {
    const { ctx, menu } = setup();
    ctx.toggleMenu();
    ctx.closeMenu();
    vi.advanceTimersByTime(100);
    ctx.toggleMenu();
    vi.advanceTimersByTime(1000);
    expect(ctx.open).toBe(true);
    expect(menu.getAttribute("popover")).toBe("manual");
  });

  it("closes at once when the page scrolls, not when its own list does", () => {
    const { ctx, menu, list } = setup();
    ctx.toggleMenu();
    list.dispatchEvent(new Event("scroll"));
    expect(ctx.open).toBe(true);
    document.body.dispatchEvent(new Event("scroll"));
    expect(ctx.open).toBe(false);
    expect(menu.hasAttribute("popover")).toBe(false);
  });

  it("closes at once on a resize", () => {
    const { ctx, menu } = setup();
    ctx.toggleMenu();
    window.dispatchEvent(new Event("resize"));
    expect(ctx.open).toBe(false);
    expect(menu.hasAttribute("popover")).toBe(false);
  });

  it("ignores a close while closed", () => {
    const { ctx, hidePopover } = setup();
    ctx.closeMenu();
    vi.advanceTimersByTime(1000);
    expect(hidePopover).not.toHaveBeenCalled();
  });

  it("returns the menu when its Select leaves the page", () => {
    const { ctx, menu } = setup();
    ctx.toggleMenu();
    ctx.destroy();
    expect(menu.hasAttribute("popover")).toBe(false);
  });

  it("opens in place in a browser without popovers", () => {
    const { ctx, menu } = setup();
    Object.assign(menu, { showPopover: undefined });
    ctx.toggleMenu();
    expect(ctx.open).toBe(true);
    expect(menu.hasAttribute("style")).toBe(false);
  });
});
