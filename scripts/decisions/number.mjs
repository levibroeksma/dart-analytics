import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { listRecords } from "./lib.mjs";

const CITE = /\[pending:([a-z0-9][a-z0-9/-]*)\]/g;
const asList = (v) =>
  (Array.isArray(v) ? v : [v]).filter((x) => typeof x === "string" && x !== "");
const EXCLUSIONS_FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  "pending-exclusions.txt",
);

export function loadExclusions(file = EXCLUSIONS_FILE) {
  return readFileSync(file, "utf8")
    .split("\n")
    .filter((l) => l !== "" && !l.startsWith("#"));
}

function isExcluded(file, exclusions) {
  return exclusions.some((e) =>
    e.endsWith("/") ? file.startsWith(e) : file === e,
  );
}

function pad(n) {
  return `D${String(n).padStart(4, "0")}`;
}

export function numberPending({
  root,
  files,
  exclusions = loadExclusions(),
  dryRun = false,
}) {
  const records = listRecords(root);
  let max = 0;
  const pending = [];
  const bySlug = new Map();
  const byQualified = new Map();
  const add = (map, key, id) => map.set(key, [...(map.get(key) ?? []), id]);
  const landedBySlug = new Map();
  const landedByQualified = new Map();
  for (const { path, record } of records) {
    const file = basename(path, ".md");
    const domain = dirname(relative(root, path));
    const m = /^D(\d{4})$/.exec(String(record.fm.id));
    if (m) {
      max = Math.max(max, Number(m[1]));
      const slug = file.replace(/^D\d{4}-/, "");
      add(landedBySlug, slug, m[0]);
      add(landedByQualified, `${domain}/${slug}`, m[0]);
    } else if (/^pending-[a-z0-9-]+$/.test(file)) {
      pending.push({ path, domain, slug: file.slice("pending-".length) });
    }
  }
  pending.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

  const errors = [];
  const plan = [];
  let next = max + 1;
  for (const p of pending) {
    const key = `${p.domain}/${p.slug}`;
    const landed = landedByQualified.get(key);
    if (landed) {
      errors.push(
        `${p.path}: ${landed.join(", ")} already has this slug in ${p.domain}; delete this file if it is that record, or pick another slug`,
      );
    }
    const id = pad(next++);
    add(byQualified, key, id);
    add(bySlug, p.slug, id);
    plan.push({
      path: p.path,
      id,
      to: join(dirname(p.path), `${id}-${p.slug}.md`),
    });
  }
  // A pending record wins over a numbered one with the same slug. The numbered
  // ones resolve citations a stacked branch made before its base was numbered.
  const resolve = (ref, file) => {
    const ids = ref.includes("/")
      ? (byQualified.get(ref) ?? landedByQualified.get(ref) ?? [])
      : (bySlug.get(ref) ?? landedBySlug.get(ref) ?? []);
    if (ids.length === 1) return ids[0];
    errors.push(
      ids.length === 0
        ? `${file}: unresolved citation for "${ref}"`
        : `${file}: ambiguous citation for "${ref}"; qualify it as <domain>/${ref}`,
    );
    return null;
  };

  const edits = [];
  for (const file of files) {
    if (isExcluded(file, exclusions) || !existsSync(file)) continue;
    const text = readFileSync(file, "utf8");
    const body = text.replace(CITE, (whole, ref) => resolve(ref, file) ?? whole);
    if (body !== text) edits.push([file, body]);
  }
  for (const p of plan) {
    const { fm } = records.find((r) => r.path === p.path).record;
    for (const target of asList(fm.supersedes)) {
      if (!records.some(({ record }) => record.fm.id === target)) {
        errors.push(`${p.path}: supersedes ${target}, which does not exist`);
      }
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
  if (dryRun) {
    return {
      renames: plan.map((p) => [p.path, p.to]),
      rewrites: edits.map(([file]) => file),
    };
  }

  const rewrites = [];
  for (const [file, body] of edits) {
    writeFileSync(file, body);
    rewrites.push(file);
  }
  const byRecordId = new Map(
    records.map(({ path, record }) => [String(record.fm.id), path]),
  );
  const supersededBy = new Map();
  for (const p of plan) {
    const rec = records.find((r) => r.path === p.path).record;
    for (const target of asList(rec.fm.supersedes)) {
      const tpath = byRecordId.get(target);
      if (!tpath) continue;
      const cur = supersededBy.get(tpath) ?? { ids: [], date: "" };
      cur.ids.push(p.id);
      if (rec.fm.date) cur.date = rec.fm.date;
      supersededBy.set(tpath, cur);
    }
  }
  for (const [tpath, { ids, date }] of supersededBy) {
    let text = readFileSync(tpath, "utf8");
    const old = text.match(/^superseded-by:(.*)$/m);
    const prior = old
      ? asList(
          old[1]
            .replace(/\s+#.*$/, "")
            .trim()
            .replace(/^\[|\]$/g, "")
            .split(",")
            .map((x) => x.trim()),
        )
      : [];
    const all = [...new Set([...prior, ...ids])];
    const value = all.length === 1 ? all[0] : `[${all.join(", ")}]`;
    text = text.replace(/^superseded-by:.*$/m, `superseded-by: ${value}`);
    text = text.replace(/^status:.*$/m, "status: superseded");
    if (date) text = text.replace(/^date:.*$/m, `date: ${date}`);
    writeFileSync(tpath, text);
    rewrites.push(tpath);
  }
  const renames = [];
  for (const p of plan) {
    const text = readFileSync(p.path, "utf8");
    writeFileSync(p.path, text.replace(/^id:.*$/m, `id: ${p.id}`));
    renameSync(p.path, p.to);
    renames.push([p.path, p.to]);
  }
  return { renames, rewrites };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--check");
  const files = readFileSync(0, "utf8").split("\n").filter(Boolean);
  try {
    const out = numberPending({ root: "decisions", files, dryRun });
    if (dryRun) {
      console.log(`PASS: ${out.renames.length} pending decision(s) can be numbered`);
    } else {
      for (const [a, b] of out.renames) console.log(`renamed ${a} -> ${b}`);
      for (const f of out.rewrites) console.log(`rewrote ${f}`);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
