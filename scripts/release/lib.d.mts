export type Level = "none" | "patch" | "minor" | "major" | "breaking";
export type Bump = "none" | "patch" | "minor" | "major";
export interface Version {
  major: number;
  minor: number;
  patch: number;
}
export const LABELS: { major: string; minor: string; patch: string; skip: string };
export const INITIAL: Version;
export function parseTitle(title: string | null | undefined): {
  type: string | null;
  scope: string | null;
  breaking: boolean;
};
export function isShipped(path: string): boolean;
export function isPage(path: string): boolean;
export function parseVersion(v: string | null | undefined): Version | null;
export function formatVersion(v: Version): string;
export function classify(merge: {
  title: string;
  labels?: string[];
  body?: string;
  files?: (string | { status: string; path: string })[];
  override?: Exclude<Level, "breaking">;
}): { level: Level; reason: string };
export function bumpFor(level: Level, current: Version): Bump;
export function highest(bumps: Bump[]): Bump;
export function nextVersion(current: Version, bump: Bump): Version;
