/** The shared part of a skill section's Alpine scope: one read on mount, its error with a retry, and `placeholder` figures of the loaded size until it lands. */
export function skillSection<Progress>(
  fetchProgress: () => Promise<Progress>,
  placeholder: Progress,
) {
  return {
    loading: true,
    error: null as string | null,
    progress: placeholder,

    init() {
      void this.load();
    },

    async load() {
      this.loading = true;
      this.error = null;
      try {
        this.progress = await fetchProgress();
      } catch (cause) {
        this.error = cause instanceof Error ? cause.message : "load failed";
      } finally {
        this.loading = false;
      }
    },
  };
}
