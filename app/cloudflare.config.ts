import { bindings, defineConfig } from "cf/config";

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
    },
  },
});
