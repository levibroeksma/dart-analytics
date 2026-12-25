import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@server/bug-report-mail", () => ({ bugReportMail: vi.fn() }));
vi.mock("@services/player.service", () => ({ readProfile: vi.fn() }));

import { bugReportMail } from "@server/bug-report-mail";
import { readProfile } from "@services/player.service";
import { sendBugReport } from "@services/bug-report.service";

const send = vi.fn();
const limit = vi.fn();
const reporter = { playerId: "p1", email: "sam@example.test" };
const report = {
  where: "Cricket, play",
  description: "Undo keeps the 20 closed.",
  screenshot: null as string | null,
  screens: ["/games", "/games/cricket/play"],
  sessionId: null,
  appVersion: "7644502",
  device: { userAgent: "iPhone", viewport: "390 x 844", installed: true },
  lastError: {
    code: "SERVICE_UNAVAILABLE",
    method: "POST",
    path: "/api/sessions",
    requestId: "req-9",
    at: "2026-12-25T19:13:00.000Z",
  },
  sentAt: "25 Dec 2026, 20:14",
};

describe("sendBugReport", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(bugReportMail).mockReturnValue({
      email: { send },
      limiter: { limit },
      from: "bugs@example.test",
      to: "owner@example.test",
    });
    vi.mocked(readProfile).mockResolvedValue({
      displayName: "Sam\nBcc: x",
      dartsDescription: null,
      dartsWeightGrams: null,
    });
    limit.mockResolvedValue({ success: true });
  });

  it("emails the owner with the tester's words first, replying to the tester", async () => {
    await expect(sendBugReport(reporter, report)).resolves.toEqual({
      ok: true,
      data: {},
    });
    const [message] = send.mock.calls[0];
    expect(message.to).toBe("owner@example.test");
    expect(message.replyTo).toBe("sam@example.test");
    expect(message.subject).toBe("Bug: Cricket, play · Sam Bcc: x");
    expect(message.attachments).toBeUndefined();
    const lines = message.text.split("\n");
    expect(lines[0]).toBe("Undo keeps the 20 closed.");
    expect(lines).toContain("Screens      /games > /games/cricket/play");
    expect(lines).toContain("Request id   req-9");
  });

  it("attaches the screenshot", async () => {
    await sendBugReport(reporter, { ...report, screenshot: "/9j/AAAA" });
    expect(send.mock.calls[0][0].attachments).toEqual([
      {
        content: "/9j/AAAA",
        filename: "screenshot.jpg",
        type: "image/jpeg",
        disposition: "attachment",
      },
    ]);
  });

  it("leaves out the reply address when the token has none", async () => {
    await sendBugReport({ playerId: "p1" }, report);
    expect(send.mock.calls[0][0]).not.toHaveProperty("replyTo");
  });

  it("refuses a player over the limit without sending", async () => {
    limit.mockResolvedValue({ success: false });
    await expect(sendBugReport(reporter, report)).resolves.toMatchObject({
      code: "RATE_LIMITED",
    });
    expect(limit).toHaveBeenCalledWith({ key: "p1" });
    expect(send).not.toHaveBeenCalled();
  });

  it("answers SERVICE_UNAVAILABLE without the cause when the email is refused", async () => {
    send.mockRejectedValue(new Error("E_SENDER_DOMAIN_NOT_AVAILABLE"));
    await expect(sendBugReport(reporter, report)).resolves.toEqual({
      ok: false,
      code: "SERVICE_UNAVAILABLE",
    });
  });

  it("answers SERVICE_UNAVAILABLE while the email is not configured", async () => {
    vi.mocked(bugReportMail).mockReturnValue(null);
    await expect(sendBugReport(reporter, report)).resolves.toMatchObject({
      code: "SERVICE_UNAVAILABLE",
    });
  });
});
