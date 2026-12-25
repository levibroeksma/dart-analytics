import type { CreateBugReportRequestInput } from "@routes/types";
import { bugReportMail } from "@server/bug-report-mail";
import { readProfile } from "./player.service";
import type { BugReporter, ServiceResult } from "./types";

/** Drops line breaks and other control characters from a value used on one line. */
function singleLine(value: string): string {
  return value.replace(/\p{Cc}+/gu, " ").trim();
}

/** The plain-text body: the tester's words first, then one aligned line per detail. */
function reportText(
  reporter: BugReporter,
  name: string,
  report: CreateBugReportRequestInput,
): string {
  const { device, lastError } = report;
  const details: [string, string][] = [
    ["Where", report.where],
    ["Screens", report.screens.join(" > ") || "none"],
    ["Session", report.sessionId ?? "none"],
    ["Player", `${name} (${reporter.playerId})`],
    ["App version", report.appVersion],
    ["Device", device.userAgent],
    [
      "Display",
      `${device.viewport}, ${device.installed ? "home-screen app" : "browser"}`,
    ],
    [
      "Last error",
      lastError
        ? `${lastError.code}, ${lastError.method} ${lastError.path}, ${lastError.at}`
        : "none",
    ],
    ["Request id", lastError?.requestId || "none"],
    ["Sent", report.sentAt],
  ];
  const lines = details.map(([label, value]) => `${label.padEnd(12)} ${value}`);
  return `${report.description}\n\n--\n${lines.join("\n")}\n`;
}

/**
 * Emails one bug report to the configured owner address. The recipient never
 * comes from the request. A refused send is logged with its cause and
 * answered with SERVICE_UNAVAILABLE, so the tester can try again.
 */
export async function sendBugReport(
  reporter: BugReporter,
  report: CreateBugReportRequestInput,
): Promise<ServiceResult<Record<string, never>>> {
  const mail = bugReportMail();
  if (!mail) {
    return {
      ok: false,
      code: "SERVICE_UNAVAILABLE",
      details: { reason: "bug report email is not configured" },
    };
  }

  const { success } = await mail.limiter.limit({ key: reporter.playerId });
  if (!success) return { ok: false, code: "RATE_LIMITED" };

  const name = singleLine((await readProfile(reporter.playerId)).displayName);
  try {
    await mail.email.send({
      from: { email: mail.from, name: "Dart Analytics" },
      to: mail.to,
      subject: `Bug: ${report.where} · ${name}`,
      text: reportText(reporter, name, report),
      ...(reporter.email ? { replyTo: reporter.email } : {}),
      ...(report.screenshot
        ? {
            attachments: [
              {
                content: report.screenshot,
                filename: "screenshot.jpg",
                type: "image/jpeg",
                disposition: "attachment" as const,
              },
            ],
          }
        : {}),
    });
  } catch (error) {
    console.error("[bug-report] email refused", error);
    return { ok: false, code: "SERVICE_UNAVAILABLE" };
  }
  return { ok: true, data: {} };
}
