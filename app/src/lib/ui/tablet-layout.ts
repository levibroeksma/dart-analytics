/** The media condition of the `tablet:` classes in `global.css`. */
export const TABLET_QUERY = "(min-width: 44rem) and (min-height: 37.5rem)";

/** Whether the screen is a tablet, either way up; false without `matchMedia`. */
export function isTablet(): boolean {
  return globalThis.matchMedia?.(TABLET_QUERY).matches ?? false;
}
