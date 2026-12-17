import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { query } from "@midsite/database";
import { hashPassword, signIn, signUp, verifyPassword } from "../../admin/src/lib/auth";

vi.mock("@midsite/database", () => ({ query: vi.fn() }));

beforeEach(() => vi.mocked(query).mockReset());
afterEach(() => vi.restoreAllMocks());

describe("admin auth with PostgreSQL", () => {
  it("hashes passwords with scrypt and verifies without timing-unsafe string comparison", async () => {
    const encoded = await hashPassword("correct horse battery staple");
    expect(encoded.startsWith("scrypt$")).toBe(true);
    await expect(verifyPassword("correct horse battery staple", encoded)).resolves.toBe(true);
    await expect(verifyPassword("wrong password", encoded)).resolves.toBe(false);
  });

  it("creates normalized credentials in auth_user", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [{ id: "user-1", email: "merchant@example.com" }] } as never);
    const session = await signUp(" Merchant@Example.COM ", "correct horse battery staple");
    expect(session.user).toEqual({ id: "user-1", email: "merchant@example.com" });
    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(/INSERT INTO auth_user/i),
      ["merchant@example.com", expect.stringMatching(/^scrypt\$/)],
    );
  });

  it("accepts a legacy SHA-256 hash and upgrades it after successful login", async () => {
    const legacyHash = createHash("sha256").update("correct horse battery staple").digest("hex");
    vi.mocked(query)
      .mockResolvedValueOnce({ rows: [{ id: "user-1", email: "merchant@example.com", password_hash: legacyHash }] } as never)
      .mockResolvedValueOnce({ rows: [], rowCount: 1 } as never);

    const session = await signIn(" Merchant@Example.COM ", "correct horse battery staple");
    expect(session.user.id).toBe("user-1");
    expect(query).toHaveBeenNthCalledWith(2,
      expect.stringMatching(/UPDATE auth_user[\s\S]*SET password_hash/i),
      [expect.stringMatching(/^scrypt\$/), "user-1", legacyHash],
    );
  });

  it("returns a generic credential error for a wrong password", async () => {
    const encoded = await hashPassword("correct horse battery staple");
    vi.mocked(query).mockResolvedValueOnce({
      rows: [{ id: "user-1", email: "merchant@example.com", password_hash: encoded }],
    } as never);
    await expect(signIn("merchant@example.com", "wrong password")).rejects.toThrow("Email atau password salah.");
    expect(query).toHaveBeenCalledTimes(1);
  });
});
