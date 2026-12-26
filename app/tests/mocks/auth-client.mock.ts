import { vi } from "vitest";

export function createAuthClientMock() {
  return {
    getSession: vi.fn(),
    signIn: { email: vi.fn() },
    signOut: vi.fn(),
    changePassword: vi.fn(),
    forgetPassword: { emailOtp: vi.fn() },
    emailOtp: { resetPassword: vi.fn() },
  };
}
