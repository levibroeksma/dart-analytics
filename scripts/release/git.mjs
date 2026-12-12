// git and GitHub access for the release job and the history replay.

import { execFileSync } from "node:child_process";
import { formatVersion, parseVersion } from "./lib.mjs";

export function git(args, opts = {}) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28, ...opts });
}

// "@<sha>" lines followed by name-status lines, as printed by firstParentLog.
export function parseLog(text) {
  const commits = [];
  for (const line of text.split("\n")) {
    if (line.startsWith("@")) {
      commits.push({ sha: line.slice(1), files: [] });
    } else if (line.trim() && commits.length) {
      const [status, ...paths] = line.split("\t");
      commits.at(-1).files.push({ status: status[0], path: paths.at(-1) });
    }
  }
  return commits;
}

export function firstParentLog(from, to) {
  const range = from ? `${from}..${to}` : to;
  return parseLog(
    git(["log", "--first-parent", "--reverse", "-m", "--name-status", "--format=@%H", range]),
  );
}

// Folds first-parent commits into the PR merge they lead up to. Commits after
// the last PR merge are returned as `rest`.
export function groupByPr(commits, prBySha) {
  const merges = [];
  let files = [];
  for (const c of commits) {
    files.push(...c.files);
    const pr = prBySha.get(c.sha);
    if (!pr) continue;
    merges.push({ ...pr, sha: c.sha, files });
    files = [];
  }
  return { merges, rest: files };
}

export function highestTag(ref) {
  const versions = git(["tag", "--merged", ref, "--list", "v*"])
    .split("\n")
    .map(parseVersion)
    .filter(Boolean)
    .sort((a, b) => a.major - b.major || a.minor - b.minor || a.patch - b.patch);
  return versions.at(-1) ?? null;
}

export function fileTitle(sha, path) {
  try {
    const text = git(["show", `${sha}:${path}`]);
    return /^# (.+)$/m.exec(text)?.[1]?.trim() ?? null;
  } catch {
    return null;
  }
}

export function tagName(version) {
  return `v${formatVersion(version)}`;
}

// Annotated tag dated at the merge, so `git tag --sort=creatordate` follows history.
export function createTag(name, sha, message, date) {
  git(["tag", "-a", name, sha, "-m", message], {
    env: { ...process.env, GIT_COMMITTER_DATE: date },
  });
}

export function pushTags(names, batch = 100) {
  for (let i = 0; i < names.length; i += batch) {
    git(["push", "origin", ...names.slice(i, i + batch).map((n) => `refs/tags/${n}`)]);
  }
}

export function deleteRemoteTags(names, batch = 100) {
  for (let i = 0; i < names.length; i += batch) {
    git(["push", "origin", "--delete", ...names.slice(i, i + batch).map((n) => `refs/tags/${n}`)]);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function github({ token = process.env.GITHUB_TOKEN, repo = process.env.GITHUB_REPOSITORY } = {}) {
  if (!token || !repo) throw new Error("GITHUB_TOKEN and GITHUB_REPOSITORY must be set");
  const base = `https://api.github.com/repos/${repo}`;

  async function call(method, path, body, attempt = 0) {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const limited = res.status === 429 || (res.status === 403 && res.headers.get("retry-after"));
    if (limited && attempt < 5) {
      const wait = Number(res.headers.get("retry-after") ?? 60) * 1000;
      console.log(`rate limited on ${method} ${path}; waiting ${wait / 1000}s`);
      await sleep(wait);
      return call(method, path, body, attempt + 1);
    }
    if (res.status === 204) return null;
    const json = await res.json();
    if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${json.message}`);
    return json;
  }

  async function pages(path) {
    const all = [];
    for (let page = 1; ; page++) {
      const sep = path.includes("?") ? "&" : "?";
      const batch = await call("GET", `${path}${sep}per_page=100&page=${page}`);
      all.push(...batch);
      if (batch.length < 100) return all;
    }
  }

  return {
    repo,
    call,
    pages,
    async pullForCommit(sha) {
      const prs = await call("GET", `/commits/${sha}/pulls`);
      return prs.find((p) => p.merge_commit_sha === sha) ?? null;
    },
    mergedPulls: async () =>
      (await pages("/pulls?state=closed&base=main")).filter((p) => p.merged_at),
    releases: () => pages("/releases"),
    createRelease: (tag, body, latest) =>
      call("POST", "/releases", { tag_name: tag, name: tag, body, make_latest: latest ? "true" : "false" }),
    markLatest: (id) => call("PATCH", `/releases/${id}`, { make_latest: "true" }),
    deleteRelease: (id) => call("DELETE", `/releases/${id}`),
  };
}

export function toMerge(pr) {
  return {
    number: pr.number,
    title: pr.title,
    labels: (pr.labels ?? []).map((l) => (typeof l === "string" ? l : l.name)),
    body: pr.body ?? "",
    mergedAt: pr.merged_at,
  };
}
