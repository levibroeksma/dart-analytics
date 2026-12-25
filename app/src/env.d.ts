/// <reference path="../.astro/types.d.ts" />

interface AppLocalsAuth {
  authUserId: string;
  playerId?: string;
  /** JWT name claim — present only on the provision route (D76). */
  name?: string;
  /** JWT email claim, the reply address of a bug report. */
  email?: string;
}

declare namespace App {
  interface Locals {
    requestId: string;
    auth?: AppLocalsAuth;
  }
}

interface ImportMetaEnv {
  /** `on` shows the bug report form and deploys its email bindings; anything else hides it. */
  readonly PUBLIC_BUG_REPORTS?: string;
  /** The deployed commit, named in bug reports. */
  readonly PUBLIC_APP_VERSION?: string;
}

declare module "cloudflare:workers" {
  type BugReportMail = import("@server/types").BugReportMail;

  /** The Worker's bindings and secrets this app reads by name; each is absent until set up. */
  export const env: {
    BUG_REPORT_EMAIL?: BugReportMail["email"];
    BUG_REPORT_LIMIT?: BugReportMail["limiter"];
    BUG_REPORT_FROM?: string;
    BUG_REPORT_TO?: string;
  };
}
