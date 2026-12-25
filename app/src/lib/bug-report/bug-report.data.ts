import { createBugReport } from "@client/api/bug-reports";
import { SessionApiError } from "@client/api/session-api-error";
import type { CreateBugReportRequestInput } from "@client/api/types";
import type { BugReportContext, ReportDetail } from "@lib/types";
import { deviceLabel, isInstalled } from "./device";
import { prepareScreenshot } from "./screenshot";
import {
  lastApiError,
  screenLabel,
  screenOptions,
  visitedScreens,
} from "./trail";

const NOT_SENT =
  "Your report was not sent. Check your connection and try again.";
const TOO_MANY = "You sent several reports just now. Try again in a minute.";
const BAD_IMAGE = "This image can't be used. Choose another one.";

/** The deployed commit's short hash; `dev` in a local build. */
const APP_VERSION = (import.meta.env.PUBLIC_APP_VERSION || "dev").slice(0, 7);

/** The local time and time zone of sending. */
function sentAt(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const time = new Date().toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return `${time} (${zone})`;
}

/** An id as its first and last characters, enough to recognise it by. */
function shortId(id: string): string {
  return id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}

/** The session on screen: a routine's game step before the current game. */
function openSessionId({ $store }: BugReportContext): string | null {
  return $store.trainingSession.gameSessionId ?? $store.game.sessionId;
}

/** The "Details sent with your report" rows. */
function detailRows(form: BugReportContext): ReportDetail[] {
  const session = openSessionId(form);
  return [
    { label: "Name, email", value: "from your account" },
    { label: "Screens", value: form.screens.map(screenLabel).join(" › ") },
    { label: "Session", value: session ? shortId(session) : "none" },
    { label: "App version", value: APP_VERSION },
    { label: "Device", value: deviceLabel(navigator.userAgent) },
    { label: "Last error", value: lastApiError()?.code ?? "none" },
  ];
}

/** The request body: what the tester filled in and what the app adds. */
function reportOf(form: BugReportContext): CreateBugReportRequestInput {
  return {
    where: form.where
      ? screenLabel(form.where).slice(0, 120)
      : "Somewhere else",
    description: form.description.trim(),
    screenshot: form.screenshot?.base64 ?? null,
    screens: [...form.screens],
    sessionId: openSessionId(form),
    appVersion: APP_VERSION,
    device: {
      userAgent: navigator.userAgent.slice(0, 400),
      viewport: `${window.innerWidth} x ${window.innerHeight}`,
      installed: isInstalled(),
    },
    lastError: lastApiError(),
    sentAt: sentAt(),
  };
}

/** Sends the form; a failure keeps what the tester wrote. */
async function sendReport(form: BugReportContext): Promise<void> {
  if (!form.canSend) return;
  form.loading = true;
  form.error = "";
  try {
    await createBugReport(reportOf(form));
    form.description = "";
    form.screenshot = null;
    form.sent = true;
  } catch (cause) {
    const limited =
      cause instanceof SessionApiError && cause.code === "RATE_LIMITED";
    form.error = limited ? TOO_MANY : NOT_SENT;
  } finally {
    form.loading = false;
  }
}

/**
 * The bug report sheet's scope. A `bug-report-open` window event opens it.
 * Closing keeps the text, so a sheet closed by accident loses nothing; a sent
 * report clears it.
 */
export function bugReport() {
  return {
    isOpen: false,
    sent: false,
    loading: false,
    detailsOpen: false,
    error: "",
    where: "",
    description: "",
    screens: [] as string[],
    screenshot: null as BugReportContext["screenshot"],

    get options() {
      return screenOptions(this.screens);
    },

    get canSend(): boolean {
      return this.description.trim() !== "" && !this.loading;
    },

    get details(): ReportDetail[] {
      return detailRows(this as unknown as BugReportContext);
    },

    open(this: BugReportContext) {
      if (this.isOpen) return;
      this.screens = visitedScreens();
      if (this.description === "") this.where = this.options[0].value;
      this.error = "";
      this.sent = false;
      this.detailsOpen = false;
      this.isOpen = true;
    },

    close(this: BugReportContext) {
      if (!this.loading) this.isOpen = false;
    },

    async pick(this: BugReportContext, input: HTMLInputElement) {
      const file = input.files?.[0];
      input.value = "";
      if (!file) return;
      this.error = "";
      try {
        this.screenshot = await prepareScreenshot(file);
      } catch {
        this.error = BAD_IMAGE;
      }
    },

    send(this: BugReportContext) {
      return sendReport(this);
    },
  };
}
