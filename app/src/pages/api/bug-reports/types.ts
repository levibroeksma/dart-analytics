import { z } from "zod";

/** One line of text: no control characters, so a value cannot forge another line of the email. */
function line(max: number) {
  return z
    .string()
    .max(max)
    .regex(/^[^\p{Cc}]*$/u);
}

/** The first bytes of every JPEG (`FF D8 FF`) in base64. */
const JPEG_BASE64_START = "/9j/";

/** 1 MiB of image as base64. */
const MAX_SCREENSHOT_BASE64 = Math.ceil((1024 * 1024) / 3) * 4;

/** Contract: docs/architecture/06-API/04-Endpoint-Contracts.md §Bug Reports. */
export const CreateBugReportRequest = z.strictObject({
  where: line(120).min(1),
  description: z.string().trim().min(1).max(2000),
  screenshot: z
    .base64()
    .max(MAX_SCREENSHOT_BASE64)
    .startsWith(JPEG_BASE64_START)
    .nullable(),
  screens: z.array(line(200)).max(8),
  sessionId: line(64).nullable(),
  appVersion: line(64),
  device: z.strictObject({
    userAgent: line(400),
    viewport: line(32),
    installed: z.boolean(),
  }),
  lastError: z
    .strictObject({
      code: line(64),
      method: line(8),
      path: line(300),
      requestId: line(64),
      at: line(40),
    })
    .nullable(),
  sentAt: line(80),
});

export type CreateBugReportRequestInput = z.infer<
  typeof CreateBugReportRequest
>;
