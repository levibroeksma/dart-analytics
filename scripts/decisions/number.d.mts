export function loadExclusions(file?: string): string[];
export function numberPending(args: {
  root: string;
  files: string[];
  exclusions?: string[];
  dryRun?: boolean;
}): { renames: [string, string][]; rewrites: string[] };
