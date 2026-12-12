// Merge-time release job, run by .github/workflows/release.yml on every push
// to main: releases everything merged since the highest v* tag in one version.
// DRY_RUN=1 prints the notes instead of creating the tag and release.

import { appendFileSync, readFileSync } from "node:fs";
import { formatVersion } from "./lib.mjs";
import { planBatch, notesValues, render } from "./plan.mjs";
import {
  createTag,
  fileTitle,
  firstParentLog,
  git,
  github,
  groupByPr,
  highestTag,
  pushTags,
  tagName,
  toMerge,
} from "./git.mjs";

const TEMPLATE = ".github/release-notes-template.md";
const dryRun = process.env.DRY_RUN === "1";
const summary = (text) =>
  process.env.GITHUB_STEP_SUMMARY ? appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`) : console.log(text);

const head = git(["rev-parse", process.env.GITHUB_SHA ?? "HEAD"]).trim();
const last = highestTag(head);
if (!last) {
  summary("No `v*` tag yet: the history replay (`release-backfill.yml`) has not run, so nothing is released.");
  process.exit(0);
}

const gh = github();
const commits = firstParentLog(tagName(last), head);
const prBySha = new Map();
for (const c of commits) {
  const pr = await gh.pullForCommit(c.sha);
  if (pr) prBySha.set(c.sha, toMerge(pr));
}
const { merges } = groupByPr(commits, prBySha);
const { releases } = planBatch(merges, last);

if (releases.length === 0) {
  summary(`No release: ${merges.map((m) => `#${m.number}`).join(", ") || "no PR merges"} since v${formatVersion(last)} ship nothing.`);
  process.exit(0);
}

const [release] = releases;
const name = tagName(release.version);
const notes = render(
  readFileSync(TEMPLATE, "utf8"),
  notesValues(release, { repo: gh.repo, titleOf: (p) => fileTitle(head, p) }),
);

if (dryRun) {
  console.log(`${name} on ${head}\n\n${notes}`);
  process.exit(0);
}

createTag(name, head, `Release ${name}`, release.merge.mergedAt);
pushTags([name]);
await gh.createRelease(name, notes, true);
summary(`Released **${name}** (${release.bump}: ${release.reason}) for #${release.merge.number}.`);
