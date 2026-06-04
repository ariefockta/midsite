// API Access section — Business plan only
import Link from "next/link";
import { hasFeature } from "@/lib/quota";

interface ApiSectionProps {
  planId: string;
  tenantId: string;
}

export function ApiSection({ planId, tenantId }: ApiSectionProps) {
  const canAccess = hasFeature(planId, "apiAccess");

  if (!canAccess) {
    return (
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">code</span>
          API Access
        </h2>
        <div className="p-4 rounded-xl bg-secondary-container/10 border border-secondary/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary text-[18px]">lock</span>
            <p className="text-body-sm text-on-surface-variant">API Access — Fitur Business. Dapatkan akses API untuk integrasi custom.</p>
          </div>
          <Link href="/billing" className="text-primary text-body-sm font-semibold hover:underline">
            Upgrade
          </Link>
        </div>
      </div>
    );
  }

  const maskedKey = tenantId.slice(0, 8) + "••••••••••••••••••••";
  const webhookUrl = "https://yourdomain.com/api/webhooks/midtrans";

  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
      <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">code</span>
        API Access
      </h2>
      <div className="space-y-4">
        {/* API Key */}
        <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
          <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">API Key</label>
          <div className="flex items-center gap-3 mt-2">
            <code className="text-body-md text-on-surface font-mono bg-surface-container-high px-3 py-1.5 rounded-lg flex-1 truncate">
              {maskedKey}
            </code>
            <button
              type="button"
              className="px-3 py-1.5 rounded-full border border-outline-variant text-body-sm text-on-surface-variant hover:border-primary hover:text-primary transition-colors flex items-center gap-1"
              title="Copy API Key"
            >
              <span className="material-symbols-outlined text-[16px]">content_copy</span>
              Copy
            </button>
          </div>
        </div>

        {/* Webhook URL */}
        <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
          <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Webhook URL</label>
          <div className="flex items-center gap-3 mt-2">
            <code className="text-body-md text-on-surface font-mono bg-surface-container-high px-3 py-1.5 rounded-lg flex-1 truncate">
              {webhookUrl}
            </code>
          </div>
          <p className="text-label-sm font-label text-on-surface-variant mt-2">URL ini menerima callback dari Midtrans.</p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            className="px-4 py-2 rounded-full border border-outline-variant text-body-sm text-on-surface-variant hover:border-error hover:text-error transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span>
            Regenerate Key
          </button>
          <Link
            href="/help"
            className="px-4 py-2 rounded-full border border-outline-variant text-body-sm text-on-surface-variant hover:border-primary hover:text-primary transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[16px]">menu_book</span>
            API Documentation
          </Link>
        </div>
      </div>
    </div>
  );
}
