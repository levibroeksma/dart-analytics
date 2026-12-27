import { isTablet } from "./tablet-layout";

type BoxStyle = Pick<CSSStyleDeclaration, "top" | "left" | "width" | "height"> &
  Partial<Pick<CSSStyleDeclaration, "translate">>;

type GrowingCardContext = {
  open: boolean;
  $refs: { card: HTMLElement; slot: HTMLElement };
  $dispatch(name: string): void;
  $nextTick(callback: () => void): void;
};

const EXPANDED_BOX: BoxStyle = {
  top: "calc(env(safe-area-inset-top) + 1rem)",
  left: "max(1rem, env(safe-area-inset-left))",
  width:
    "calc(100vw - max(1rem, env(safe-area-inset-left)) - max(1rem, env(safe-area-inset-right)))",
  height: "calc(100dvh - env(safe-area-inset-top) - 2rem)",
};

/** A window in the middle of a tablet; the `card-window` utility sets its size. */
const WINDOW_BOX: BoxStyle = {
  top: "50dvh",
  left: "50vw",
  width: "min(var(--window-width), 100vw - 3rem)",
  height: "var(--window-height, auto)",
  translate: "-50% -50%",
};

function boxOf(el: HTMLElement): BoxStyle {
  const { top, left, width, height } = el.getBoundingClientRect();
  return {
    top: `${top}px`,
    left: `${left}px`,
    width: `${width}px`,
    height: `${height}px`,
  };
}

function pin(card: HTMLElement, box: BoxStyle) {
  Object.assign(card.style, { position: "fixed", zIndex: "50", ...box });
}

/** Grows the pinned card into its window. A height of `auto` cannot animate, so it is measured first. */
function growToWindow(card: HTMLElement) {
  const { top, left, width, height } = card.style;
  card.style.transition = "none";
  pin(card, WINDOW_BOX);
  const full = `${card.offsetHeight}px`;
  pin(card, { top, left, width, height, translate: "0 0" });
  void card.offsetWidth;
  card.style.transition = "";
  pin(card, { ...WINDOW_BOX, height: full });
}

/**
 * Alpine factory for GrowingCard: the card grows from its in-flow box to
 * cover the viewport inset by 1rem or the safe area at the sides, and shrinks back. The slot keeps the
 * card's height while it is pinned, so the page beneath does not shift;
 * inline styles are cleared once the closing `height` transition ends.
 * Expanding dispatches `expand`, so the caller can load what the open card
 * shows. On a tablet the open card is a window in the middle of the screen, as
 * high as its content or its `--window-height`.
 */
export function growingCard() {
  return {
    open: false,

    expand(this: GrowingCardContext) {
      if (this.open) return;
      const { card, slot } = this.$refs;
      const origin = boxOf(card);
      slot.style.height = origin.height;
      pin(card, origin);
      void card.offsetWidth;
      if (!isTablet()) pin(card, EXPANDED_BOX);
      this.open = true;
      if (isTablet()) this.$nextTick(() => growToWindow(card));
      this.$dispatch("expand");
    },

    collapse(this: GrowingCardContext) {
      const { card, slot } = this.$refs;
      if (card.style.translate) {
        card.style.height = `${card.offsetHeight}px`;
        void card.offsetWidth;
        card.style.translate = "0 0";
      }
      pin(card, boxOf(slot));
      this.open = false;
    },

    settle(this: GrowingCardContext, event: TransitionEvent) {
      if (event.propertyName !== "height") return;
      if (this.open) {
        if (this.$refs.card.style.translate)
          this.$refs.card.style.height = WINDOW_BOX.height;
        return;
      }
      this.$refs.card.removeAttribute("style");
      this.$refs.slot.style.height = "";
    },
  };
}
