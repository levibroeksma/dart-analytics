// Turns an ordered list of merges into releases, and a release into notes.
// Pure: git and the GitHub API are read by release.mjs and backfill.mjs.
//
// A merge: { number, title, labels, body, sha, mergedAt, files, override? }
// where files is [{ status: "A" | "M" | "D" | "R…", path }], every file its
// first-parent range changed (commits pushed without a PR fold into the next PR).

import {
  bumpFor,
  classify,
  formatVersion,
  highest,
  nextVersion,
} from "./lib.mjs";

const MAX_DECISIONS = 15;

function judge(merge, version) {
  const { level, reason } = classify({
    ...merge,
    files: merge.files.map((f) => f.path),
  });
  return { merge, reason, bump: bumpFor(level, version) };
}

// One release per shipping merge, oldest first (the history replay).
export function planEach(merges, start) {
  const releases = [];
  let version = start;
  let folded = [];
  for (const merge of merges) {
    const j = judge(merge, version);
    if (j.bump === "none") {
      folded.push(j);
      continue;
    }
    const previous = version;
    version = nextVersion(version, j.bump);
    releases.push({ version, previous, bump: j.bump, reason: j.reason, merge, others: folded });
    folded = [];
  }
  return { releases, unreleased: folded.map((j) => j.merge) };
}

// One release for everything since the last tag, at the highest bump among
// those merges (the merge-time job; catches up after a failed run).
export function planBatch(merges, start) {
  const judged = merges.map((m) => judge(m, start));
  const bump = highest(judged.map((j) => j.bump));
  if (bump === "none") return { releases: [], unreleased: merges };
  const lead = judged.findLast((j) => j.bump === bump);
  return {
    releases: [
      {
        version: nextVersion(start, bump),
        previous: start,
        bump,
        reason: lead.reason,
        merge: lead.merge,
        others: judged.filter((j) => j !== lead),
      },
    ],
    unreleased: [],
  };
}

export function bodySection(body, heading) {
  const lines = (body ?? "").replace(/<!--[\s\S]*?-->/g, "").split("\n");
  const start = lines.findIndex((l) => new RegExp(`^##\\s+${heading}\\s*$`, "i").test(l));
  if (start === -1) return "";
  const end = lines.findIndex((l, i) => i > start && /^##\s/.test(l));
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join("\n")
    .trim()
    .replace(/^-\s*$/gm, "")
    .trim();
}

function firstParagraph(body) {
  const text = (body ?? "").replace(/<!--[\s\S]*?-->/g, "");
  const para = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !p.startsWith("#") && !p.startsWith("_Requested by"));
  return para ?? "";
}

export function summaryOf(merge) {
  return bodySection(merge.body, "Summary") || firstParagraph(merge.body) || merge.title;
}

const prLine = (m) => `#${m.number} ${m.title}`;

// Every file of the release's range: the releasing merge and the others.
function rangeFiles(release) {
  return [release.merge, ...release.others.map((j) => j.merge)].flatMap((m) => m.files);
}

function added(release, re) {
  return [...new Set(rangeFiles(release).filter((f) => f.status === "A" && re.test(f.path)).map((f) => f.path))].sort();
}

export function decisionLines(release, titleOf) {
  const paths = added(release, /^decisions\/.+\/D\d{3,}-[^/]+\.md$/);
  const lines = paths.slice(0, MAX_DECISIONS).map((p) => {
    const id = /\/(D\d+)-/.exec(p)[1];
    return `- ${id} ${titleOf(p) ?? p}`;
  });
  if (paths.length > MAX_DECISIONS) lines.push(`- and ${paths.length - MAX_DECISIONS} more`);
  return lines.join("\n");
}

export function databaseLines(release) {
  return added(release, /^database\/(migrations|seeds)\//)
    .map((p) => `- \`${p}\``)
    .join("\n");
}

function otherLine(j) {
  const note = j.bump === "none" ? "" : ` (${j.bump}, released with this version)`;
  return `- ${prLine(j.merge)}${note}`;
}

export function notesValues(release, { repo, titleOf = () => null }) {
  const v = formatVersion(release.version);
  const prev = release.previous && formatVersion(release.previous);
  const first = !prev || prev === "0.0.0";
  return {
    version: v,
    previous: first ? "" : prev,
    date: (release.merge.mergedAt ?? "").slice(0, 10),
    bump: release.bump,
    reason: release.reason,
    pr: prLine(release.merge),
    summary: summaryOf(release.merge),
    changes: bodySection(release.merge.body, "Changes"),
    decisions: decisionLines(release, titleOf),
    database: databaseLines(release),
    also: release.others.map(otherLine).join("\n"),
    compare: first ? "" : `https://github.com/${repo}/compare/v${prev}...v${v}`,
  };
}

// {{key}} is replaced; {{#key}} … {{/key}} is kept only when key has a value.
// The leading HTML comment is the template's documentation and is dropped.
export function render(template, values) {
  const body = template.replace(/^<!--[\s\S]*?-->\s*/, "");
  const sections = body.replace(/\{\{#(\w+)\}\}\n?([\s\S]*?)\{\{\/\1\}\}\n?/g, (_, key, inner) =>
    values[key] ? `${inner.trim()}\n\n` : "",
  );
  return sections
    .replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? "")
    .replace(/\n{3,}/g, "\n\n")
    .trim() + "\n";
}

// <PR number>\t<major|minor|patch|none>\t<why>; # starts a comment line.
export function parseOverrides(text, file = "overrides") {
  const map = new Map();
  for (const line of text.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const [number, level] = line.split("\t");
    if (!["major", "minor", "patch", "none"].includes(level)) {
      throw new Error(`${file}: bad level "${level}" for #${number}`);
    }
    map.set(Number(number), level);
  }
  return map;
}
