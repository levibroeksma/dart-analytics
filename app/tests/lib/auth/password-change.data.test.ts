import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@client/auth/password", () => ({ changePassword: vi.fn() }));

import { changePassword } from "@client/auth/password";
import { passwordChange } from "@auth/password-change.data";

function filled() {
  const sheet = passwordChange();
  sheet.open();
  sheet.current = "old";
  sheet.next = "nine-darter";
  return sheet;
}

describe("passwordChange", () => {
  beforeEach(() => vi.resetAllMocks());

  it("can save once the current password is there and the new one has 8 characters", () => {
    const sheet = filled();
    expect(sheet.canSave).toBe(true);
    sheet.next = "1234567";
    expect(sheet.canSave).toBe(false);
    sheet.next = "12345678";
    sheet.current = "";
    expect(sheet.canSave).toBe(false);
  });

  it("changes the password, confirms and drops both passwords", async () => {
    vi.mocked(changePassword).mockResolvedValue(undefined);
    const sheet = filled();
    const saving = sheet.save();
    expect(sheet.loading).toBe(true);
    expect(sheet.canSave).toBe(false);
    await saving;
    expect(changePassword).toHaveBeenCalledWith("old", "nine-darter");
    expect(sheet).toMatchObject({
      done: true,
      loading: false,
      current: "",
      next: "",
    });
  });

  it("marks the current password on a wrong one and keeps the sheet open", async () => {
    vi.mocked(changePassword).mockRejectedValue({ code: "INVALID_PASSWORD" });
    const sheet = filled();
    await sheet.save();
    expect(sheet).toMatchObject({
      isOpen: true,
      done: false,
      loading: false,
      errorField: "current",
      error: "Your current password is incorrect.",
      next: "nine-darter",
    });
  });

  it("does nothing when saved before it is filled in", async () => {
    const sheet = passwordChange();
    sheet.open();
    await sheet.save();
    expect(changePassword).not.toHaveBeenCalled();
  });

  it("stays open while saving, and closing drops what was typed", () => {
    const sheet = filled();
    sheet.loading = true;
    sheet.close();
    expect(sheet.isOpen).toBe(true);
    sheet.loading = false;
    sheet.close();
    expect(sheet).toMatchObject({ isOpen: false, current: "", next: "" });
  });

  it("opens clean after an earlier change", () => {
    const sheet = filled();
    sheet.done = true;
    sheet.error = "x";
    sheet.open();
    expect(sheet).toMatchObject({ isOpen: true, done: false, error: "" });
  });
});
