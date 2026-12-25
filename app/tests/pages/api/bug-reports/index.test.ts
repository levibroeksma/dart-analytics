import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@services/bug-report.service", () => ({ sendBugReport: vi.fn() }));

import { sendBugReport } from "@services/bug-report.service";
import { POST } from "@routes/bug-reports/index";
import { CreateBugReportRequest } from "@routes/types";

const report = {
  where: "Cricket, play",
  description: "Undo keeps the 20 closed.",
  screenshot: null,
  screens: ["/games", "/games/cricket/play"],
  sessionId: "0198f200-0000-7000-8000-000000000001",
  appVersion: "7644502",
  device: { userAgent: "iPhone", viewport: "390 x 844", installed: true },
  lastError: null,
  sentAt: "25 Dec 2026, 20:14 (Europe/Amsterdam)",
};

function post(body: unknown) {
  return POST({
    locals: {
      requestId: "req-1",
      auth: { authUserId: "a1", playerId: "p1", email: "sam@example.test" },
    },
    request: new Request("https://example.test/api/bug-reports", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  } as never) as Promise<Response>;
}

describe("POST /api/bug-reports", () => {
  beforeEach(() => vi.resetAllMocks());

  it("sends the report as the verified caller", async () => {
    vi.mocked(sendBugReport).mockResolvedValue({ ok: true, data: {} });
    expect((await post(report)).status).toBe(201);
    expect(sendBugReport).toHaveBeenCalledWith(
      { playerId: "p1", email: "sam@example.test" },
      report,
    );
  });

  it("answers 429 when the caller sends too many", async () => {
    vi.mocked(sendBugReport).mockResolvedValue({
      ok: false,
      code: "RATE_LIMITED",
    });
    expect((await post(report)).status).toBe(429);
  });

  it("refuses a report without a description and sends nothing", async () => {
    expect((await post({ ...report, description: "  " })).status).toBe(422);
    expect(sendBugReport).not.toHaveBeenCalled();
  });
});

describe("CreateBugReportRequest", () => {
  const accepts = (change: object) =>
    CreateBugReportRequest.safeParse({ ...report, ...change }).success;

  it("bounds the description at 2000 characters", () => {
    expect(accepts({ description: "x".repeat(2000) })).toBe(true);
    expect(accepts({ description: "x".repeat(2001) })).toBe(false);
  });

  it("refuses a line break in a one-line field", () => {
    expect(accepts({ where: "Cricket\nBcc: x" })).toBe(false);
    expect(accepts({ screens: ["/games\r\nPlayer: x"] })).toBe(false);
  });

  it("takes a JPEG of at most 1 MiB and nothing else", () => {
    const jpeg = (bytes: number) =>
      Buffer.concat([
        Buffer.from([0xff, 0xd8, 0xff]),
        Buffer.alloc(bytes - 3),
      ]).toString("base64");
    expect(accepts({ screenshot: jpeg(1024 * 1024) })).toBe(true);
    expect(accepts({ screenshot: jpeg(1024 * 1024 + 3) })).toBe(false);
    expect(
      accepts({ screenshot: Buffer.from("<svg></svg>").toString("base64") }),
    ).toBe(false);
  });

  it("refuses an unknown field, such as a recipient", () => {
    expect(accepts({ to: "someone@example.test" })).toBe(false);
  });
});
