import { describe, expect, it, vi } from "vitest";
import { skillSection } from "@lib/stats/sections/skill-section.data";

describe("skillSection", () => {
  it("holds the placeholder until the read of init lands", async () => {
    const section = skillSection(vi.fn().mockResolvedValue("read"), "empty");
    expect(section).toMatchObject({ loading: true, progress: "empty" });
    section.init();
    await vi.waitFor(() => expect(section.loading).toBe(false));
    expect(section.progress).toBe("read");
  });

  it("keeps the message of a failed read and clears it on a retry", async () => {
    const read = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce("read");
    const section = skillSection(read, "empty");
    await section.load();
    expect(section).toMatchObject({ loading: false, error: "offline" });
    await section.load();
    expect(section).toMatchObject({ error: null, progress: "read" });
  });
});
