---
id: pending
status: accepted
date: 2026-12-16
origin: contemporaneous
original-date:
tags: [context-system, CI, deploy, cloudflare]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Worker config moves to cloudflare.config.ts and CI deploys with `cf deploy --prebuilt`

## Context and Problem Statement

`@astrojs/cloudflare` 15 (PR #1499) no longer reads `wrangler.jsonc`. With a Wrangler config and no `cloudflare.config.ts`, its `astro:config:setup` hook throws, so `astro check` (the type gate) and `astro build` fail. Its build output also moves from `dist/` to `.cloudflare/output/v1/`, which `wrangler deploy` cannot deploy.

## Decision Drivers

- Stay on the latest adapter (Dependabot majors are taken, not pinned).
- The production deploy in `deploy.yml` must keep working on the first merge.
- Worker secrets set on Cloudflare must survive deploys.

## Considered Options

- Generate `cloudflare.config.ts` with `cf migrate` and deploy with `cf deploy --prebuilt` (chosen).
- Keep `@astrojs/cloudflare` 14 and ignore its majors.

## Decision Outcome

Chosen option: "`cloudflare.config.ts` + `cf deploy --prebuilt`", because it is the adapter's supported path and `deploy.yml` keeps its build step and its `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` secrets unchanged.

### Consequences

- Good, because the adapter major lands and the deploy keeps one build (`astro build`) and one upload.
- Bad, because `wrangler.jsonc` stays for `wrangler secret` commands, so its name, date and flags must be kept in step with `cloudflare.config.ts` by hand.
- Neutral, because the adapter now also declares `SESSION` (KV) and `IMAGES` bindings by default.

### Confidence

Medium — `cf deploy --prebuilt --dry-run` passes locally; the first real deploy runs on merge. Secrets survive `cf deploy` since cf 1.0.0-beta.8 (repo uses 1.1.0).

### Revisit When

- `wrangler secret` is no longer used: delete `wrangler.jsonc`.

### Confirmation

`scripts/check-types.sh` (`astro check`) fails if `cloudflare.config.ts` is missing; the deploy job fails if the build output and deploy command disagree.

## Pros and Cons of the Options

### `cloudflare.config.ts` + `cf deploy --prebuilt`

- Good, because it follows the adapter's and Cloudflare's migration guides.
- Bad, because the deploy CLI changes from `wrangler` to `cf`.

### Keep `@astrojs/cloudflare` 14

- Good, because nothing changes.
- Bad, because the app falls behind the adapter and its security fixes.

## Evidence / More Information

- PR #1499; https://developers.cloudflare.com/cf/wrangler/migrate/ ; https://developers.cloudflare.com/cf/ci/
