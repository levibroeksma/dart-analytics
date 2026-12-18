import { loadsOn } from "@lib/client/alpine/store-routes";
import { fetchSettings, saveSettings } from "@client/api/settings";

/**
 * The player's app mode. Defaults to quick score until a load succeeds, so a
 * failed or slow settings call leaves every game visible rather than hiding
 * the whole games page behind a network error.
 *
 * Registered through `Alpine.store("settings", settingsStore())`, so Alpine
 * calls `init()` once its interceptors resolve — that is the sanctioned
 * hydration hook, `x-init` being forbidden repo-wide. It loads only on the
 * routes that read it (`loadsOn`); elsewhere `loaded` stays false.
 */
export function settingsStore(
  currentPath: () => string = () => globalThis.location?.pathname ?? "",
) {
  return {
    captureModeKey: "RECREATIONAL",
    inputModeKey: "QUICK_SCORE",
    loading: false,
    /**
     * `true` once the first load settles, success or failure. Drives the
     * skeleton: `loading` also flips during saves, which must not blank the UI.
     */
    loaded: false,
    error: null as string | null,

    async init() {
      if (loadsOn(currentPath(), "settings")) await this.load();
    },

    async load() {
      this.loading = true;
      this.error = null;
      try {
        const settings = await fetchSettings();
        this.captureModeKey = settings.defaultCaptureModeKey;
        this.inputModeKey = settings.defaultInputModeKey;
      } catch (cause) {
        this.error = cause instanceof Error ? cause.message : "load failed";
      } finally {
        this.loading = false;
        this.loaded = true;
      }
    },

    async save(captureModeKey: string, inputModeKey: string) {
      this.loading = true;
      this.error = null;
      try {
        const settings = await saveSettings({
          defaultCaptureModeKey: captureModeKey,
          defaultInputModeKey: inputModeKey,
        });
        this.captureModeKey = settings.defaultCaptureModeKey;
        this.inputModeKey = settings.defaultInputModeKey;
      } catch (cause) {
        this.error = cause instanceof Error ? cause.message : "save failed";
      } finally {
        this.loading = false;
      }
    },
  };
}
