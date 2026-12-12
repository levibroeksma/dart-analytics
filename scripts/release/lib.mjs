// Pure release rules: which merges ship, how far each one bumps the version,
// and the next version. The rules are written out in
// docs/architecture/03-Engineering-Workflow.md § Versioning and Releases;
// this file is their only implementation, shared by the merge-time release
// job and the one-off history replay.

const TITLE = /^(?<type>[a-z]+)(?:\((?<scope>[^)]*)\))?(?<bang>!)?:\s/;

const SHIPPED = [
  /^app\/src\//,
  /^app\/public\//,
  /^app\/(package|package-lock)\.json$/,
  /^app\/(astro\.config\.mjs|wrangler\.jsonc|tsconfig\.json)$/,
  /^database\/(migrations|seeds)\//,
];

const RANK = { none: 0, patch: 1, minor: 2, major: 3 };

export const LABELS = {
  major: "release:major",
  minor: "release:minor",
  patch: "release:patch",
  skip: "release:skip",
};

export function parseTitle(title) {
  const m = TITLE.exec(title ?? "");
  if (!m) return { type: null, scope: null, breaking: false };
  return {
    type: m.groups.type,
    scope: m.groups.scope ?? null,
    breaking: Boolean(m.groups.bang),
  };
}

const PAGES = "app/src/pages/";

export function isPage(path) {
  return path.startsWith(PAGES) && !path.startsWith(`${PAGES}api/`) && path.endsWith(".astro");
}

export function isShipped(path) {
  if (path.endsWith(".md")) return false;
  return SHIPPED.some((re) => re.test(path));
}

export function parseVersion(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v ?? "");
  if (!m) return null;
  return { major: +m[1], minor: +m[2], patch: +m[3] };
}

export function formatVersion({ major, minor, patch }) {
  return `${major}.${minor}.${patch}`;
}

function hasBreakingFooter(body) {
  return /^BREAKING[ -]CHANGE:/m.test(body ?? "");
}

// The level one merge asks for, before the 0.x rule is applied, and why.
// `override` is a level from the backfill overrides file; it ranks with labels.
// `files` are paths, or { status, path } changes: only a change with status "A"
// can add a page.
export function classify({ title, labels = [], body = "", files = [], override }) {
  const changes = files.map((f) => (typeof f === "string" ? { status: "M", path: f } : f));
  const addedPages = changes.filter((c) => c.status === "A" && isPage(c.path)).map((c) => c.path.slice(PAGES.length));
  if (labels.includes(LABELS.skip)) return { level: "none", reason: `${LABELS.skip} label` };
  for (const level of ["major", "minor", "patch"]) {
    if (labels.includes(LABELS[level])) return { level, reason: `${LABELS[level]} label` };
  }
  if (override) return { level: override, reason: "level set in backfill-overrides.tsv" };
  const { type, scope, breaking } = parseTitle(title);
  if (scope === "design-sync") return { level: "patch", reason: "design sync run" };
  const shipped = changes.map((c) => c.path).filter(isShipped);
  if (shipped.length === 0) return { level: "none", reason: "ships nothing" };
  if (scope === "deps-dev") return { level: "none", reason: "deps-dev update" };
  const where = shippedAreas(shipped);
  if (breaking || hasBreakingFooter(body)) return { level: "breaking", reason: `breaking change, ships ${where}` };
  if (addedPages.length) return { level: "minor", reason: `adds a page (${addedPages.join(", ")})` };
  if (type === "feat") return { level: "minor", reason: `feat title, ships ${where}` };
  return { level: "patch", reason: `${type ? `${type} title` : "untyped title"}, ships ${where}` };
}

function shippedAreas(paths) {
  const areas = new Set(
    paths.map((p) => {
      const [a, b] = p.split("/");
      return a === "database" || b === "src" || b === "public" ? `${a}/${b}` : "app config";
    }),
  );
  return [...areas].sort().join(", ");
}

// The bump a level causes at the current version. A "breaking" level is a
// major from 1.0.0 on and a minor while the version is 0.x: 1.0.0 is only
// reached through the release:major label (owner, 2026-12-12).
export function bumpFor(level, current) {
  if (level === "breaking") return current.major === 0 ? "minor" : "major";
  return level;
}

export function highest(bumps) {
  return bumps.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), "none");
}

export function nextVersion(current, bump) {
  const { major, minor, patch } = current;
  if (bump === "major") return { major: major + 1, minor: 0, patch: 0 };
  if (bump === "minor") return { major, minor: minor + 1, patch: 0 };
  if (bump === "patch") return { major, minor, patch: patch + 1 };
  return current;
}

export const INITIAL = { major: 0, minor: 0, patch: 0 };
