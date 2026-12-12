import type { FileChange, Merge } from "./plan.mjs";

export function parseLog(text: string): { sha: string; files: FileChange[] }[];
export function groupByPr(
  commits: { sha: string; files: FileChange[] }[],
  prBySha: Map<string, Omit<Merge, "sha" | "files">>,
): { merges: Merge[]; rest: FileChange[] };
export function toMerge(pr: {
  number: number;
  title: string;
  labels?: ({ name: string } | string)[];
  body?: string | null;
  merged_at: string;
}): Omit<Merge, "sha" | "files">;
