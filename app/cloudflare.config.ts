import { bindings, defineConfig } from "cf/config";

/**
 * The bug report's email and rate-limit bindings, deployed only while the form
 * is switched on, so a deploy before the Email Service setup (DEPLOYMENT.md
 * Phase 6) is unaffected. 3 reports a minute per player.
 */
const bugReportBindings =
  process.env.PUBLIC_BUG_REPORTS === "on"
    ? {
        BUG_REPORT_EMAIL: bindings.sendEmail(),
        BUG_REPORT_LIMIT: bindings.rateLimit({
          namespace: "1001",
          simple: { limit: 3, period: 60 },
        }),
      }
    : {};

// Worker config for @astrojs/cloudflare 15, which no longer reads wrangler.jsonc.
// Secrets (DATABASE_URL, NEON_AUTH_*) live on the Worker, set once per
// DEPLOYMENT.md; `cf deploy` keeps them.
export default defineConfig({
  worker: {
    name: "app",
    compatibilityDate: "2026-07-04",
    compatibilityFlags: ["global_fetch_strictly_public", "nodejs_compat"],
    entrypoint: "@astrojs/cloudflare/entrypoints/server",
    observability: {
      enabled: true,
    },
    env: {
      ASSETS: bindings.assets(),
      ...bugReportBindings,
    },
  },
});
