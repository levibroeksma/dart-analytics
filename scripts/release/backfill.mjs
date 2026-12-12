// One-off replay of the release rules over every PR merged into main, run by
// .github/workflows/release-backfill.yml. Plan:
// docs/superpowers/specs/2026-12-12-release-versioning-design.md § Backfill plan.
//
//   node scripts/release/backfill.mjs --out DIR            dry run: versions.tsv + notes/
//   node scripts/release/backfill.mjs --out DIR --apply    also create tags, then releases
//   node scripts/release/backfill.mjs --out DIR --undo     delete the replay's releases and tags
//
// Resumable: an existing tag or release is skipped.

import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { formatVersion, INITIAL } from "./lib.mjs";
import { notesValues, parseOverrides, planEach, render } from "./plan.mjs";
import {
  createTag,
  deleteRemoteTags,
  fileTitle,
  firstParentLog,
  git,
  github,
  groupByPr,
  pushTags,
  tagName,
  toMerge,
} from "./git.mjs";

const TEMPLATE = ".github/release-notes-template.md";
const OVERRIDES = "scripts/release/backfill-overrides.tsv";
const PAUSE_MS = 7500; // 480 releases an hour, under the 500/hour content-creation limit

const { values: args } = parseArgs({
  options: {
    out: { type: "string", default: "release-backfill" },
    head: { type: "string", default: "HEAD" },
    apply: { type: "boolean", default: false },
    undo: { type: "boolean", default: false },
  },
});

const summary = (text) =>
  process.env.GITHUB_STEP_SUMMARY ? appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`) : console.log(text);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const gh = github();
const head = git(["rev-parse", args.head]).trim();
const overrides = parseOverrides(readFileSync(OVERRIDES, "utf8"), OVERRIDES);
const prBySha = new Map(
  (await gh.mergedPulls()).map((p) => [
    p.merge_commit_sha,
    { ...toMerge(p), override: overrides.get(p.number) },
  ]),
);
const { merges } = groupByPr(firstParentLog(null, head), prBySha);
const { releases, unreleased } = planEach(merges, INITIAL);
const template = readFileSync(TEMPLATE, "utf8");

mkdirSync(join(args.out, "notes"), { recursive: true });
const rows = ["version\tpr\tsha\tmerged_at\tbump\treason"];
for (const r of releases) {
  const name = tagName(r.version);
  r.name = name;
  r.notes = render(template, notesValues(r, { repo: gh.repo, titleOf: (p) => fileTitle(r.merge.sha, p) }));
  writeFileSync(join(args.out, "notes", `${name}.md`), r.notes);
  rows.push([name, r.merge.number, r.merge.sha, r.merge.mergedAt, r.bump, r.reason].join("\t"));
}
writeFileSync(join(args.out, "versions.tsv"), `${rows.join("\n")}\n`);

const count = (b) => releases.filter((r) => r.bump === b).length;
summary(
  [
    `### Release replay to ${head.slice(0, 8)}`,
    "",
    `${merges.length} PRs → ${releases.length} releases (${count("major")} major, ${count("minor")} minor, ${count("patch")} patch), ending at **v${formatVersion(releases.at(-1)?.version ?? INITIAL)}**.`,
    unreleased.length ? `${unreleased.length} merges after the last release wait for the next one.` : "",
    "",
    "| Version | PR | Bump | Why |",
    "| - | - | - | - |",
    ...releases.map((r) => `| ${r.name} | #${r.merge.number} | ${r.bump} | ${r.reason} |`),
  ].join("\n"),
);

const remoteTags = new Set(
  git(["ls-remote", "--tags", "origin", "v*"])
    .split("\n")
    .map((l) => l.split("\t")[1]?.replace(/^refs\/tags\//, "").replace(/\^\{\}$/, ""))
    .filter(Boolean),
);

if (args.undo) {
  const ours = new Set(releases.map((r) => r.name));
  for (const rel of await gh.releases()) {
    if (ours.has(rel.tag_name)) await gh.deleteRelease(rel.id);
  }
  deleteRemoteTags([...ours].filter((n) => remoteTags.has(n)));
  summary(`Undo: deleted the replay's releases and tags.`);
} else if (args.apply) {
  const newTags = releases.filter((r) => !remoteTags.has(r.name));
  for (const r of newTags) createTag(r.name, r.merge.sha, `Release ${r.name}`, r.merge.mergedAt);
  pushTags(newTags.map((r) => r.name));

  const existing = new Set((await gh.releases()).map((rel) => rel.tag_name));
  let created = 0;
  let last = null;
  for (const r of releases) {
    if (existing.has(r.name)) continue;
    last = await gh.createRelease(r.name, r.notes, false);
    created++;
    await sleep(PAUSE_MS);
  }
  const newest = (await gh.releases()).find((rel) => rel.tag_name === releases.at(-1)?.name) ?? last;
  if (newest) await gh.markLatest(newest.id);
  summary(`Applied: ${newTags.length} tags pushed, ${created} releases created.`);
}
