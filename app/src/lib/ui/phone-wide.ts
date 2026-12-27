/** The media condition of the `phone-wide:` classes in `global.css`. */
export const PHONE_WIDE_QUERY =
  "(orientation: landscape) and (min-width: 35rem) and (height < 37.5rem)";

/** Whether the screen is a phone on its side now; false without `matchMedia`. */
export function isPhoneWide(): boolean {
  return globalThis.matchMedia?.(PHONE_WIDE_QUERY).matches ?? false;
}

/** Calls `listener` each time the phone turns. Returns the function that stops it. */
export function onPhoneTurn(listener: (wide: boolean) => void): () => void {
  const query = globalThis.matchMedia?.(PHONE_WIDE_QUERY);
  const notify = (event: { matches: boolean }) => listener(event.matches);
  query?.addEventListener("change", notify);
  return () => query?.removeEventListener("change", notify);
}
