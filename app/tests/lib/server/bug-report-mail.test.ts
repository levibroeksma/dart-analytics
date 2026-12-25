import { describe, it, expect, vi, beforeEach } from "vitest";

const env = vi.hoisted(() => ({}) as Record<string, unknown>);
vi.mock("cloudflare:workers", () => ({ env }));

import { bugReportMail } from "@server/bug-report-mail";

const complete = {
  BUG_REPORT_EMAIL: { send: vi.fn() },
  BUG_REPORT_LIMIT: { limit: vi.fn() },
  BUG_REPORT_FROM: "bugs@example.test",
  BUG_REPORT_TO: "owner@example.test",
};

describe("bugReportMail", () => {
  beforeEach(() => {
    for (const key of Object.keys(env)) delete env[key];
    Object.assign(env, complete);
  });

  it("returns the bindings and addresses", () => {
    expect(bugReportMail()).toEqual({
      email: complete.BUG_REPORT_EMAIL,
      limiter: complete.BUG_REPORT_LIMIT,
      from: "bugs@example.test",
      to: "owner@example.test",
    });
  });

  it.each(Object.keys(complete))("is null without %s", (key) => {
    delete env[key];
    expect(bugReportMail()).toBeNull();
  });
});
