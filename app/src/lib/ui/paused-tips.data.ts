import { pickTip, tipDisplayMs } from "@lib/training/tips/tip-pick";
import { prefersReducedMotion } from "@lib/ui/motion";

/** How long the tip card slides out to the left before the next tip shows. */
export const TIP_SLIDE_MS = 440;

/**
 * Sets `inert` on every sibling along the path from `root` up to the body, so
 * keyboard focus cannot reach content the paused screen covers. Returns the
 * release, which lifts it once; an element already `inert` is left to its
 * owner, and one marked `data-above-pause` stays usable, because it opens over
 * the paused screen.
 */
function isolate(root: Element): () => void {
  const marked: Element[] = [];
  for (let node = root; node.parentElement; node = node.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (sibling === node || sibling.hasAttribute("inert")) continue;
      if (sibling.hasAttribute("data-above-pause")) continue;
      if (["SCRIPT", "STYLE", "LINK"].includes(sibling.tagName)) continue;
      sibling.setAttribute("inert", "");
      marked.push(sibling);
    }
  }
  return () => {
    for (const element of marked.splice(0)) element.removeAttribute("inert");
  };
}

type TipKey = string | null | undefined;

/** Loads the statistics tips on first use, so a game that is never paused does not ship them. */
async function defaultStatTips(key: TipKey): Promise<string[]> {
  const { loadStatTips } = await import("@lib/training/tips/stat-tips");
  return loadStatTips(key);
}

/** The statistics tips per key: `request` loads a key once, `pick` draws with whatever has arrived. */
function statsByKey(load: (key: TipKey) => Promise<string[]>) {
  const loaded = new Map<TipKey, readonly string[]>();
  return {
    pick: (key: TipKey, previous: string | null) =>
      pickTip(key, previous, undefined, undefined, loaded.get(key)),
    request(key: TipKey) {
      if (loaded.has(key)) return;
      loaded.set(key, []);
      void load(key).then(
        (tips) => loaded.set(key, tips),
        () => {},
      );
    },
  };
}

/**
 * Alpine factory for the paused-screen tip: `start()` shows a tip for the
 * key `readKey()` returns and changes it after `tipDisplayMs(tip)`: the card
 * slides out to the left for `TIP_SLIDE_MS`, then the next tip slides in from
 * the right (`slide`: `rest`, `out`, `in`). With reduced motion the tip swaps
 * in place. `stop()`
 * ends the rotation; the last tip is remembered so the next one differs.
 * The first `start()` for a key also loads the player's statistics tips; they
 * join the rotation once they arrive, and a failed load leaves the fixed ones.
 * While started it also makes everything outside the screen `inert`; `stop()`
 * and `destroy()` lift that. The screen is not a dialog (D526), so it carries
 * no dialog role.
 */
export function pausedTipsData(
  readKey: () => TipKey,
  loadStats: (key: TipKey) => Promise<string[]> = defaultStatTips,
) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let last: string | null = null;
  let release = () => {};
  const stats = statsByKey(loadStats);

  const clear = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };

  return {
    tip: "",
    visible: false,
    entering: false,

    get slide(): "rest" | "out" | "in" {
      if (!this.visible) return "out";
      return this.entering ? "in" : "rest";
    },

    show(entering = false) {
      last = stats.pick(readKey(), last);
      this.tip = last;
      this.entering = entering;
      this.visible = true;
      timer = setTimeout(() => this.change(), tipDisplayMs(last));
    },

    change() {
      if (prefersReducedMotion()) {
        this.show();
        return;
      }
      this.visible = false;
      timer = setTimeout(() => this.show(true), TIP_SLIDE_MS);
    },

    start() {
      clear();
      release();
      const root = (this as { $el?: Element }).$el;
      if (root) release = isolate(root);
      stats.request(readKey());
      this.show();
    },

    stop() {
      clear();
      release();
    },

    destroy() {
      this.stop();
    },
  };
}
