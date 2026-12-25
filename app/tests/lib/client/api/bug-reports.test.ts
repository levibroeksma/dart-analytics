import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@client/api/client", () => ({ apiRequest: vi.fn() }));

import { apiRequest } from "@client/api/client";
import { createBugReport } from "@client/api/bug-reports";

const report = { description: "x" } as never;

describe("createBugReport", () => {
  beforeEach(() => vi.resetAllMocks());

  it("posts the report once", async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      ok: true,
      requestId: "r1",
      data: {},
    });
    await createBugReport(report);
    expect(apiRequest).toHaveBeenCalledExactlyOnceWith(
      "/api/bug-reports",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(report),
      }),
    );
  });

  it("throws the failure's code", async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      ok: false,
      requestId: "r1",
      error: { code: "RATE_LIMITED", message: "", retryable: false },
    });
    await expect(createBugReport(report)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
  });
});
