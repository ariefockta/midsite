"use client";
import { useState, useTransition } from "react";

interface Props {
  defaultMode?: "login" | "signup";
}

export default function LoginForm({ defaultMode = "login" }: Props) {
  const [mode, setMode] = useState<"login" | "signup">(defaultMode);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:4801";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const email = formData.get("email") as string;
        const password = formData.get("password") as string;
        setError(null);
        startTransition(async () => {
          try {
            if (mode === "signup") {
              const res = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password, name: email.split("@")[0] }),
              });
              if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message || "Gagal mendaftar");
              }
            } else {
              const res = await fetch(`${baseUrl}/api/auth/sign-in/email`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
              });
              if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message || "Email atau password salah");
              }
            }
            window.location.href = "/";
          } catch (e) {
            setError(e instanceof Error ? e.message : "Gagal masuk");
          }
        });
      }}
      className="space-y-5"
    >
      <input type="hidden" name="mode" value={mode} />
      <div className="flex gap-2 p-1 bg-surface-container rounded-xl">
        <button
          type="button"
          onClick={() => setMode("login")}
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
          onClick={() => setMode("signup")}
          className={`flex-1 py-2.5 rounded-lg text-body-md font-semibold transition-all ${
            mode === "signup"
              ? "bg-primary text-on-primary shadow-sm"
              : "text-on-surface-variant hover:text-primary"
          }`}
        >
          Daftar
        </button>
      </div>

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

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-body-md font-semibold text-on-surface">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
          placeholder="Minimal 8 karakter"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-error/30 bg-error-container/20 p-4 flex items-start gap-3">
          <span className="material-symbols-outlined text-error text-[20px] mt-0.5">error</span>
          <p className="text-body-md text-on-error-container">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-primary hover:bg-primary-container text-on-primary text-body-md font-semibold py-3.5 rounded-full transition-all shadow-card hover:shadow-card-hover disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isPending ? "Memproses..." : mode === "signup" ? "Daftar" : "Masuk"}
      </button>
    </form>
  );
}
