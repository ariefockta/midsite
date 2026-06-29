"use client";

import { Suspense, useState, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function AuthPage() {
  return (
    <Suspense fallback={<AuthFallback />}>
      <AuthForm />
    </Suspense>
  );
}

function AuthFallback() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4 py-12">
      <div className="h-48 w-full max-w-md rounded-2xl border border-outline-variant/20 bg-surface-container-lowest shadow-card" />
    </div>
  );
}

function AuthForm() {
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";
  const nextPath = searchParams.get("next")?.startsWith("/") ? searchParams.get("next")! : "/account";
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Fetch tenant_id on mount
  useEffect(() => {
    fetch("/api/tenant")
      .then((r) => r.json())
      .then((data) => {
        if (data.tenant_id) setTenantId(data.tenant_id);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const name = formData.get("name") as string;
    const phone = formData.get("phone") as string;

    if (!tenantId) {
      setError("Toko tidak ditemukan");
      return;
    }

    startTransition(async () => {
      try {
        const res = await fetch("/api/auth/customer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: mode,
            tenant_id: tenantId,
            email,
            password,
            ...(mode === "register" ? { name, phone } : {}),
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error ?? "Terjadi kesalahan");
          return;
        }

        router.push(nextPath as never);
        router.refresh();
      } catch {
        setError("Gagal menghubungi server");
      }
    });
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo / Back */}
        <div className="text-center mb-8">
          <a href="/" className="inline-flex items-center gap-2 text-on-surface-variant hover:text-primary transition-colors text-body-md mb-4">
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Kembali ke toko
          </a>
          <h1 className="text-headline-md text-on-surface font-bold">
            {mode === "login" ? "Masuk ke Akun" : "Buat Akun Baru"}
          </h1>
          <p className="text-body-md text-on-surface-variant mt-2">
            {mode === "login"
              ? "Masuk untuk melihat pesanan dan mengelola akun Anda"
              : "Daftar untuk pengalaman belanja yang lebih mudah"}
          </p>
        </div>

        {/* Form card */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-8 shadow-card">
          <a href="/api/auth/google" className="mb-5 flex w-full items-center justify-center gap-3 rounded-full border border-outline-variant px-5 py-3 font-semibold text-on-surface hover:bg-surface-container">
            <span className="text-lg font-bold text-primary">G</span> Lanjutkan dengan Google
          </a>
          <div className="mb-5 flex items-center gap-3 text-label-sm text-on-surface-variant"><span className="h-px flex-1 bg-outline-variant" />atau<span className="h-px flex-1 bg-outline-variant" /></div>
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Mode toggle */}
            <div className="flex gap-2 p-1 bg-surface-container rounded-xl">
              <button
                type="button"
                onClick={() => { setMode("login"); setError(null); }}
                className={`flex-1 py-2.5 rounded-lg text-body-md font-semibold transition-all ${
                  mode === "login"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:text-primary"
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => { setMode("register"); setError(null); }}
                className={`flex-1 py-2.5 rounded-lg text-body-md font-semibold transition-all ${
                  mode === "register"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:text-primary"
                }`}
              >
                Daftar
              </button>
            </div>

            {/* Name field (register only) */}
            {mode === "register" && (
              <>
              <div className="flex flex-col gap-2">
                <label htmlFor="name" className="text-body-md font-semibold text-on-surface">
                  Nama Lengkap
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                  placeholder="Nama Anda"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="phone" className="text-body-md font-semibold text-on-surface">
                  Nomor Telepon
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                  placeholder="08xxxxxxxxxx"
                />
              </div>
              </>
            )}

            {/* Email */}
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-body-md font-semibold text-on-surface">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                placeholder="email@contoh.com"
              />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-body-md font-semibold text-on-surface">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                placeholder="Minimal 6 karakter"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-xl border border-error/30 bg-error-container/20 p-4 flex items-start gap-3">
                <span className="material-symbols-outlined text-error text-[20px] mt-0.5">error</span>
                <p className="text-body-md text-on-error-container">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isPending || !tenantId}
              className="w-full bg-primary hover:bg-primary-container text-on-primary text-body-md font-semibold py-3.5 rounded-full transition-all shadow-card hover:shadow-card-hover disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending
                ? "Memproses..."
                : mode === "register"
                  ? "Daftar"
                  : "Masuk"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
