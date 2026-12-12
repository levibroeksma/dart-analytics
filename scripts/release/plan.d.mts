import type { Bump, Version } from "./lib.mjs";

export interface FileChange {
  status: string;
  path: string;
}
export interface Merge {
  number: number;
  title: string;
  labels: string[];
  body: string;
  sha: string;
  mergedAt: string;
  files: FileChange[];
  override?: "major" | "minor" | "patch" | "none";
}
export interface Judged {
  merge: Merge;
  reason: string;
  bump: Bump;
}
export interface Release {
  version: Version;
  previous: Version;
  bump: Bump;
  reason: string;
  merge: Merge;
  others: Judged[];
}
export function planEach(merges: Merge[], start: Version): { releases: Release[]; unreleased: Merge[] };
export function planBatch(merges: Merge[], start: Version): { releases: Release[]; unreleased: Merge[] };
export function bodySection(body: string, heading: string): string;
export function summaryOf(merge: Merge): string;
export function decisionLines(release: Release, titleOf: (path: string) => string | null): string;
export function databaseLines(release: Release): string;
export function notesValues(
  release: Release,
  opts: { repo: string; titleOf?: (path: string) => string | null },
): Record<string, string>;
export function render(template: string, values: Record<string, string>): string;
export function parseOverrides(text: string, file?: string): Map<number, string>;
