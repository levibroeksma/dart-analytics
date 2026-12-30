type SelectMenuContext<Option> = {
  open: boolean;
  fixedOptions: readonly Option[];
  $refs: { menu: HTMLElement; list: HTMLElement };
  closeMenu(): void;
};

/** The close transition's 250 ms and a frame to spare. */
const COLLAPSE_MS = 280;

/** Free space between an open menu and the screen edge, in rem. */
const EDGE_REM = 1.5;

/**
 * Pins the menu over its place in the page and gives its list the side with
 * enough room: down, or up (`data-up`) where the list does not fit below and
 * there is more room above.
 */
function placeMenu(menu: HTMLElement, list: HTMLElement) {
  const { top, bottom, left, width } = menu.getBoundingClientRect();
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const edge = EDGE_REM * rem;
  const below = window.innerHeight - edge - bottom;
  const above = top - edge;
  const up = list.offsetHeight > below && above > below;
  menu.toggleAttribute("data-up", up);
  list.style.maxHeight = `min(60dvh, ${up ? above : below}px)`;
  Object.assign(menu.style, {
    position: "fixed",
    top: `${up ? bottom : top}px`,
    left: `${left}px`,
    right: "auto",
    bottom: "auto",
    width: `${width}px`,
    translate: up ? "0 -100%" : "",
  });
}

/**
 * Alpine factory for `Select`. The open menu is a popover, so it lies in the
 * browser's top layer: over every card, bar and sheet, whatever their z-index.
 * It returns to its place in the page once it has collapsed. The top layer
 * does not scroll along, so a scroll of the page or a resize closes the menu
 * and returns it at once.
 */
export function selectMenu<Option>(fixedOptions: readonly Option[]) {
  let raised: { menu: HTMLElement; list: HTMLElement } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onMove: (event: Event) => void = () => {};

  const lower = () => {
    clearTimeout(timer);
    document.removeEventListener("scroll", onMove, true);
    window.removeEventListener("resize", onMove);
    if (!raised) return;
    const { menu, list } = raised;
    raised = null;
    if (menu.isConnected) menu.hidePopover();
    menu.removeAttribute("popover");
    menu.removeAttribute("data-up");
    menu.removeAttribute("style");
    list.style.maxHeight = "";
  };

  const raise = (menu: HTMLElement, list: HTMLElement) => {
    lower();
    if (!menu.showPopover) return;
    placeMenu(menu, list);
    menu.setAttribute("popover", "manual");
    menu.showPopover();
    raised = { menu, list };
    document.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    void menu.offsetWidth;
  };

  return {
    open: false,
    fixedOptions,

    toggleMenu(this: SelectMenuContext<Option>) {
      if (this.open) return this.closeMenu();
      const { menu, list } = this.$refs;
      onMove = (event) => {
        if (event.target instanceof Node && menu.contains(event.target)) return;
        this.open = false;
        lower();
      };
      raise(menu, list);
      this.open = true;
    },

    closeMenu(this: SelectMenuContext<Option>) {
      if (!this.open) return;
      this.open = false;
      timer = setTimeout(lower, COLLAPSE_MS);
    },

    destroy() {
      lower();
    },
  };
}
