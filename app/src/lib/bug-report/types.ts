import type { CreateBugReportRequestInput } from "@client/api/types";

/** The last API request that failed, as a bug report names it. */
export type LastApiError = NonNullable<
  CreateBugReportRequestInput["lastError"]
>;

/** A choice of the form's "Where" field; `value` is the screen's path, empty for "Somewhere else". */
export type ScreenOption = { value: string; label: string };

/** A picked screenshot, ready to send. */
export type ReportScreenshot = { name: string; base64: string; size: string };

/** One row of "Details sent with your report". */
export type ReportDetail = { label: string; value: string };

/** What the form reads from the page: `this` inside `bugReport()`. */
export type BugReportContext = {
  isOpen: boolean;
  sent: boolean;
  loading: boolean;
  detailsOpen: boolean;
  error: string;
  where: string;
  description: string;
  screens: string[];
  screenshot: ReportScreenshot | null;
  readonly options: ScreenOption[];
  readonly canSend: boolean;
  readonly details: ReportDetail[];
  open(): void;
  close(): void;
  pick(input: HTMLInputElement): Promise<void>;
  send(): Promise<void>;
  $store: {
    game: { sessionId: string | null };
    trainingSession: { gameSessionId: string | null };
  };
};
