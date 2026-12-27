import { isPhoneWide, onPhoneTurn } from "./phone-wide";
import { isTablet } from "./tablet-layout";

/**
 * Alpine factory for a setup screen's rules card: closed in portrait, open on
 * a phone on its side. Turning the phone returns it to that side's own start;
 * a tap folds it either way. On a tablet it is always open.
 */
export function rulesCard() {
  let stop = () => {};
  return {
    expanded: isPhoneWide() || isTablet(),

    init() {
      stop = onPhoneTurn((wide) => {
        this.expanded = wide;
      });
    },

    destroy() {
      stop();
    },

    toggle() {
      if (isTablet()) return;
      this.expanded = !this.expanded;
    },
  };
}
