"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/customer/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } catch {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleLogout}
      disabled={loading}
      className="flex items-center gap-3 px-4 py-3 rounded-lg text-error hover:bg-error-container/10 transition-colors w-full disabled:opacity-50"
    >
      <span className="material-symbols-outlined text-[20px]">logout</span>
      <span className="text-body-md font-medium">{loading ? "Keluar..." : "Keluar"}</span>
    </button>
  );
}
