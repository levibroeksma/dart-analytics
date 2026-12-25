// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@client/api/bug-reports", () => ({ createBugReport: vi.fn() }));
vi.mock("@lib/bug-report/screenshot", () => ({ prepareScreenshot: vi.fn() }));

import { createBugReport } from "@client/api/bug-reports";
import { SessionApiError } from "@client/api/session-api-error";
import { bugReport } from "@lib/bug-report/bug-report.data";
import { prepareScreenshot } from "@lib/bug-report/screenshot";
import { recordScreen } from "@lib/bug-report/trail";
import type { BugReportContext } from "@lib/types";
import { CreateBugReportRequest } from "@routes/types";

const SESSION = "0198f3c2-0000-7000-8000-000000008b10";
const shot = { name: "shot.png", base64: "/9j/", size: "1 KB" };

function opened() {
  const scope = Object.defineProperties(
    {
      $store: {
        game: { sessionId: SESSION },
        trainingSession: { gameSessionId: null },
      },
    },
    Object.getOwnPropertyDescriptors(bugReport()),
  ) as ReturnType<typeof bugReport> & {
    $store: BugReportContext["$store"];
  };
  scope.open();
  return scope;
}

function fileInput(): HTMLInputElement {
  return { files: [{ name: "shot.png" }], value: "x" } as never;
}

describe("bugReport", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    sessionStorage.clear();
    recordScreen("/games/cricket/play");
    recordScreen("/profile");
  });

  it("opens on the last screen before Profile, with nothing to send yet", () => {
    const scope = opened();
    expect(scope.isOpen).toBe(true);
    expect(scope.where).toBe("/games/cricket/play");
    expect(scope.canSend).toBe(false);
    scope.description = "   ";
    expect(scope.canSend).toBe(false);
  });

  it("sends a report the endpoint accepts, then confirms and clears the form", async () => {
    const scope = opened();
    vi.mocked(prepareScreenshot).mockResolvedValue(shot);
    await scope.pick(fileInput());
    scope.description = " Undo is wrong. ";
    await scope.send();

    const [report] = vi.mocked(createBugReport).mock.calls[0];
    expect(CreateBugReportRequest.safeParse(report).success).toBe(true);
    expect(report).toMatchObject({
      where: "Cricket, play",
      description: "Undo is wrong.",
      screenshot: "/9j/",
      sessionId: SESSION,
    });
    expect(scope.sent).toBe(true);
    expect(scope.description).toBe("");
    expect(scope.screenshot).toBeNull();
  });

  it("keeps the text and screenshot when sending fails", async () => {
    const scope = opened();
    scope.description = "Undo is wrong.";
    scope.screenshot = shot;
    vi.mocked(createBugReport).mockRejectedValue(new Error("offline"));
    await scope.send();
    expect(scope).toMatchObject({
      sent: false,
      loading: false,
      description: "Undo is wrong.",
      screenshot: shot,
    });
    expect(scope.error).toContain("not sent");
  });

  it("asks to wait when the limit is reached", async () => {
    const scope = opened();
    scope.description = "x";
    vi.mocked(createBugReport).mockRejectedValue(
      new SessionApiError("RATE_LIMITED", "", "r1"),
    );
    await scope.send();
    expect(scope.error).toContain("in a minute");
  });

  it("stays open and sends once while a report is on its way", async () => {
    const scope = opened();
    scope.description = "x";
    let finish = () => {};
    vi.mocked(createBugReport).mockReturnValue(
      new Promise((resolve) => (finish = resolve)),
    );
    const sending = scope.send();
    await scope.send();
    scope.close();
    expect(scope.isOpen).toBe(true);
    finish();
    await sending;
    expect(createBugReport).toHaveBeenCalledOnce();
  });

  it("keeps the draft when closed and reopened", () => {
    const scope = opened();
    scope.description = "half a sentence";
    scope.where = "";
    scope.close();
    expect(scope.isOpen).toBe(false);
    scope.open();
    expect(scope).toMatchObject({ description: "half a sentence", where: "" });
  });

  it("explains an image it cannot read", async () => {
    const scope = opened();
    vi.mocked(prepareScreenshot).mockRejectedValue(new Error("decode"));
    await scope.pick(fileInput());
    expect(scope.screenshot).toBeNull();
    expect(scope.error).toContain("image");
  });

  it("lists the session the report names, a routine's game step first", () => {
    const scope = opened();
    const session = () =>
      scope.details.find(({ label }) => label === "Session")?.value;
    expect(session()).toBe("0198f3c2…8b10");
    scope.$store.trainingSession.gameSessionId = "step";
    expect(session()).toBe("step");
    scope.$store.trainingSession.gameSessionId = null;
    scope.$store.game.sessionId = null;
    expect(session()).toBe("none");
  });
});
