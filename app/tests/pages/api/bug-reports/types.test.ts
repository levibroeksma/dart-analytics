import { describe, it, expect } from "vitest";
import { CreateBugReportRequest } from "../../../../src/pages/api/bug-reports/types";

const report = {
  where: "Cricket, play",
  description: "Undo removed two darts.",
  screenshot: "/9j/4AAQ",
  screens: ["/", "/games/cricket/play"],
  sessionId: null,
  appVersion: "abc1234",
  device: { userAgent: "UA", viewport: "390 x 844", installed: true },
  lastError: null,
  sentAt: "25 Dec 2026, 18:00 (Europe/Amsterdam)",
};
const accepts = (change: object) =>
  CreateBugReportRequest.safeParse({ ...report, ...change }).success;

describe("CreateBugReportRequest", () => {
  it("accepts a full report and one without a screenshot", () => {
    expect(accepts({})).toBe(true);
    expect(accepts({ screenshot: null })).toBe(true);
  });

  it("bounds the image to 1 MiB of JPEG", () => {
    const limit = Math.ceil((1024 * 1024) / 3) * 4;
    expect(accepts({ screenshot: "/9j/".padEnd(limit, "A") })).toBe(true);
    expect(accepts({ screenshot: "/9j/".padEnd(limit + 4, "A") })).toBe(false);
  });

  it.each([
    ["an empty description", { description: "  " }],
    ["a description over 2000 characters", { description: "x".repeat(2001) }],
    ["a line break in the subject", { where: "a\nBcc: b" }],
    ["a PNG", { screenshot: "iVBORw0KGgo=" }],
    ["text that is not base64", { screenshot: "/9j/<b>" }],
    ["a ninth screen", { screens: Array(9).fill("/") }],
    ["an unknown key", { to: "someone@example.test" }],
  ])("refuses %s", (_, change) => {
    expect(accepts(change)).toBe(false);
  });
});
