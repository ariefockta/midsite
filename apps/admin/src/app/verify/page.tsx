"use client";

import { useState, useRef, useTransition, useEffect } from "react";
import { verifyOtpAction, resendOtpAction } from "./actions";

export default function VerifyPage() {
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  function handleDigitChange(index: number, value: string) {
    // Only allow digits
    const digit = value.replace(/\D/g, "").slice(-1);
    const newDigits = [...digits];
    newDigits[index] = digit;
    setDigits(newDigits);

    // Auto-focus next input
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pastedText = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pastedText) {
      const newDigits = [...digits];
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pastedText[i] ?? "";
      }
      setDigits(newDigits);
      // Focus last filled or the next empty
      const focusIdx = Math.min(pastedText.length, 5);
      inputRefs.current[focusIdx]?.focus();
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = digits.join("");
    if (code.length !== 6) {
      setError("Masukkan 6 digit kode");
      return;
    }
    setError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("code", code);
      const res = await verifyOtpAction(fd);
      if (!res.ok) {
        setError(res.error ?? "Verifikasi gagal");
      }
    });
  }

  function handleResend() {
    if (resendCooldown > 0) return;
    setResendMessage(null);
    startTransition(async () => {
      const res = await resendOtpAction();
      if (res.ok) {
        setResendCooldown(60);
        setResendMessage("Kode baru telah dikirim ke email Anda");
      } else {
        setError(res.error ?? "Gagal mengirim ulang");
      }
    });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-surface to-surface-container-low flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card p-8">
          <div className="text-center mb-8">
            <span className="material-symbols-outlined text-primary text-[48px]">mark_email_read</span>
            <h1 className="text-headline-md text-on-surface mt-4">Verifikasi Email</h1>
            <p className="text-body-md text-on-surface-variant mt-2">
              Masukkan 6 digit kode yang telah dikirim ke email Anda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* OTP Input Boxes */}
            <div className="flex justify-center gap-3" onPaste={handlePaste}>
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => { inputRefs.current[idx] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  aria-label={`Digit ${idx + 1}`}
                  className="w-12 h-14 text-center text-headline-sm font-bold rounded-xl border border-outline-variant bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                />
              ))}
            </div>

            {error && (
              <div className="rounded-xl border border-error/30 bg-error-container/20 p-4 flex items-start gap-3">
                <span className="material-symbols-outlined text-error text-[20px] mt-0.5">error</span>
                <p className="text-body-md text-on-error-container">{error}</p>
              </div>
            )}

            {resendMessage && (
              <div className="rounded-xl border border-tertiary/30 bg-tertiary-container/20 p-4 flex items-start gap-3">
                <span className="material-symbols-outlined text-tertiary text-[20px] mt-0.5">check_circle</span>
                <p className="text-body-md text-on-surface">{resendMessage}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isPending || digits.join("").length !== 6}
              className="w-full bg-primary hover:bg-primary-container text-on-primary text-body-md font-semibold py-3.5 rounded-full transition-all shadow-card disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending ? "Memverifikasi..." : "Verifikasi"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0 || isPending}
              className="text-body-md text-primary hover:underline disabled:text-on-surface-variant disabled:no-underline disabled:cursor-not-allowed"
            >
              {resendCooldown > 0
                ? `Kirim ulang OTP (${resendCooldown}s)`
                : "Kirim ulang OTP"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
