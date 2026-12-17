import { afterEach, describe, expect, it, vi } from "vitest";
import { query } from "@midsite/database";
import { sendOtp, verifyOtp } from "../../admin/src/lib/send-otp";

const { sendMailMock } = vi.hoisted(() => ({ sendMailMock: vi.fn() }));

vi.mock("@midsite/database", () => ({ query: vi.fn() }));
vi.mock("nodemailer", () => ({ createTransport: vi.fn(() => ({ sendMail: sendMailMock })) }));

afterEach(() => {
  sendMailMock.mockReset().mockResolvedValue({});
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("merchant email OTP with direct PostgreSQL", () => {
  it("stores a generated six-digit OTP with normalized email and expiry", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [], rowCount: 1 } as never);
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, text: async () => "" }));

    const code = await sendOtp(" Merchant@Example.COM ");
    expect(code).toMatch(/^\d{6}$/);
    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(/INSERT INTO email_otp/i),
      ["merchant@example.com", code, expect.any(Date)],
    );
    const expiresAt = vi.mocked(query).mock.calls[0]?.[1]?.[2] as Date;
    expect(expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 10 * 60 * 1000);
    expect(sendMailMock).toHaveBeenCalledWith(expect.objectContaining({
      to: "merchant@example.com",
      subject: "Kode Verifikasi Midsite",
    }));
  });

  it("consumes a valid OTP in one database operation", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [{ id: "otp-1" }], rowCount: 1 } as never);
    await expect(verifyOtp(" Merchant@Example.COM ", "123456")).resolves.toBe(true);
    expect(query).toHaveBeenCalledWith(
      expect.stringMatching(/UPDATE email_otp[\s\S]*SET verified = true[\s\S]*UPDATE auth_user SET email_verified = true/i),
      ["merchant@example.com", "123456"],
    );
  });

  it("rejects an OTP when no unexpired unused row matches", async () => {
    vi.mocked(query).mockResolvedValueOnce({ rows: [], rowCount: 0 } as never);
    await expect(verifyOtp("merchant@example.com", "123456")).resolves.toBe(false);
  });
});
