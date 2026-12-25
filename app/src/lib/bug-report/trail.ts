import type { LastApiError, ScreenOption } from "@lib/types";

const SCREENS_KEY = "bugReport.screens";
const ERROR_KEY = "bugReport.lastError";
const MAX_SCREENS = 8;

/** Reads a session-storage value; missing, corrupt or blocked storage reads as null. */
function read(key: string): unknown {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

/** Writes a session-storage value; blocked storage is ignored, since the trail is only an aid. */
function write(key: string, value: unknown): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
}

/** The path without its query string, cut to what a report accepts. */
function barePath(path: string, max: number): string {
  return path.split("?")[0].slice(0, max);
}

/** The screens visited in this tab, oldest first. */
export function visitedScreens(): string[] {
  const stored = read(SCREENS_KEY);
  return Array.isArray(stored)
    ? stored.filter((path): path is string => typeof path === "string")
    : [];
}

/** Adds the screen just opened to the trail; a reload of the same screen adds nothing. */
export function recordScreen(path: string): void {
  const screens = visitedScreens();
  const next = barePath(path, 200).replace(/(.)\/+$/, "$1");
  if (screens.at(-1) === next) return;
  write(SCREENS_KEY, [...screens, next].slice(-MAX_SCREENS));
}

/** The last failed API request in this tab, or null. */
export function lastApiError(): LastApiError | null {
  return read(ERROR_KEY) as LastApiError | null;
}

/** Remembers a failed API request: its code, method, path and request id, never a body. */
export function recordApiError(error: Omit<LastApiError, "at">): void {
  write(ERROR_KEY, {
    ...error,
    path: barePath(error.path, 300),
    at: new Date().toISOString(),
  });
}

/** A path in words: `/games/around-the-clock/play` reads `Around the clock, play`. */
export function screenLabel(path: string): string {
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return "Home";
  const named =
    parts.length > 1 && ["games", "training"].includes(parts[0])
      ? parts.slice(1)
      : parts;
  const text = named.join(", ").replaceAll("-", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * The "Where" choices: visited screens, newest first, without repeats and
 * without Profile, where the form itself lives; then "Somewhere else".
 */
export function screenOptions(screens: readonly string[]): ScreenOption[] {
  const paths = [...new Set([...screens].reverse())].filter(
    (path) => path !== "/profile" && path !== "/login",
  );
  return [
    ...paths.map((path) => ({ value: path, label: screenLabel(path) })),
    { value: "", label: "Somewhere else" },
  ];
}
