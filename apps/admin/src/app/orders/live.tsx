"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Props {
  tenantId: string;
}

/**
 * Real-time order updates. Strategy:
 * - MVP: polling every 5 seconds (current)
 * - Next: Insforge Realtime WebSocket channel `tenant:{id}:orders`
 *
 * Insforge Realtime wiring (when ready):
 * const channel = insforge.realtime.channel(`tenant:${tenantId}:orders`);
 * channel.on('INSERT', (payload) => router.refresh());
 */
export default function OrderListLive({ tenantId }: Props) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<string>("");
  const [newCount, setNewCount] = useState(0);

  const refresh = useCallback(() => {
    router.refresh();
    setLastUpdate(new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    setNewCount(0);
  }, [router]);

  useEffect(() => {
    if (!enabled) return;
    const interval = setInterval(() => {
      refresh();
    }, 5000);
    return () => clearInterval(interval);
  }, [enabled, refresh]);

  return (
    <div className="flex items-center gap-3 text-body-md">
      {lastUpdate && (
        <span className="text-label-sm font-label text-on-surface-variant hidden md:block">
          Updated: {lastUpdate}
        </span>
      )}
      <button
        onClick={() => setEnabled((v) => !v)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-label-sm font-label font-medium transition-all ${
          enabled
            ? "bg-tertiary/10 text-tertiary border border-tertiary/30"
            : "bg-surface-container-high text-on-surface-variant border border-outline-variant"
        }`}
      >
        <span className={`w-2 h-2 rounded-full ${enabled ? "bg-tertiary animate-pulse" : "bg-outline"}`} />
        Live {enabled ? "ON" : "OFF"}
      </button>
      <button
        onClick={refresh}
        className="text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-full p-1.5 transition-colors"
        title="Refresh"
      >
        <span className="material-symbols-outlined text-[18px]">refresh</span>
      </button>
    </div>
  );
}
