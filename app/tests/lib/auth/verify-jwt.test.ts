import { describe, it, expect, vi, beforeEach } from "vitest";

const envAccessMock = vi.fn();

vi.mock("@lib/env", () => ({
  get env() {
    return {
      auth: {
        get jwksUrl() {
          envAccessMock();
          return "https://auth.example.com/jwks";
        },
      },
    };
  },
}));

const jwtVerify = vi.hoisted(() => vi.fn());
vi.mock("jose", () => ({ createRemoteJWKSet: vi.fn(), jwtVerify }));

describe("verify-jwt", () => {
  beforeEach(() => {
    vi.resetModules();
    envAccessMock.mockClear();
  });

  it("does not access env merely by importing the module", async () => {
    await import("../../../src/lib/auth/verify-jwt");
    expect(envAccessMock).not.toHaveBeenCalled();
  });

  it("resolves null without accessing env when there is no Bearer header", async () => {
    const { verifyBearerToken } =
      await import("../../../src/lib/auth/verify-jwt");
    const result = await verifyBearerToken(null);
    expect(result).toBeNull();
    expect(envAccessMock).not.toHaveBeenCalled();
  });

  it("carries the name and email claims when they are filled strings", async () => {
    const { verifyBearerToken } =
      await import("../../../src/lib/auth/verify-jwt");
    const claims = { sub: "a1", exp: 1 };
    jwtVerify.mockResolvedValueOnce({
      payload: { ...claims, name: "Sam", email: "sam@example.test" },
    });
    expect(await verifyBearerToken("Bearer t")).toEqual({
      authUserId: "a1",
      name: "Sam",
      email: "sam@example.test",
    });
    jwtVerify.mockResolvedValueOnce({ payload: { ...claims, email: "" } });
    expect(await verifyBearerToken("Bearer t")).toEqual({ authUserId: "a1" });
  });
});
