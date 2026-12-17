"use client";

import { useState, useTransition } from "react";
import { loginAction } from "./actions";

export default function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await loginAction(fd);
      if (result && !result.ok) {
        setError(result.error ?? "Login gagal");
      }
      // redirect() in server action will handle navigation
    });
  }

  return (
    <form onSubmit={handleSubmit} className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-8 shadow-card space-y-5">
      <div className="flex flex-col gap-2">
        <label className="text-body-md font-semibold text-on-surface">Email</label>
        <input
          name="email"
          required
          autoComplete="email"
          className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-tertiary transition-all"
          placeholder="admin@contoh.com"
        />
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-body-md font-semibold text-on-surface">Password</label>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-tertiary transition-all"
          placeholder="••••••••"
        />
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-error-container/20 border border-error/30">
          <p className="text-body-md text-error">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-tertiary text-on-tertiary text-body-md font-semibold py-3.5 rounded-full hover:brightness-95 transition-all shadow-sm disabled:opacity-50"
      >
        {isPending ? "Masuk..." : "Masuk"}
      </button>
    </form>
  );
}
