import { isPhoneWide, onPhoneTurn } from "./phone-wide";

/**
 * Alpine factory for a setup screen's rules card: closed in portrait, open on
 * a phone on its side. Turning the phone returns it to that side's own start;
 * a tap folds it either way.
 */
export function rulesCard() {
  let stop = () => {};
  return {
    expanded: isPhoneWide(),

    init() {
      stop = onPhoneTurn((wide) => {
        this.expanded = wide;
      });
    },

    destroy() {
      stop();
    },

    toggle() {
      this.expanded = !this.expanded;
    },
  };
}
