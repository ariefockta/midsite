// API Access section — Business plan only
import Link from "next/link";
import { hasFeature } from "@/lib/quota";
import { getApiKey, regenerateApiKeyAction } from "./api-actions";

interface ApiSectionProps {
  planId: string;
  tenantId: string;
}

export async function ApiSection({ planId, tenantId }: ApiSectionProps) {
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

  const { key, createdAt } = await getApiKey(tenantId);
  const displayKey = key ? `${key.slice(0, 12)}${"•".repeat(20)}` : "Belum ada API key";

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
              {displayKey}
            </code>
          </div>
          {createdAt && (
            <p className="text-label-sm text-on-surface-variant mt-2">
              Dibuat: {new Date(createdAt).toLocaleString("id-ID")}
            </p>
          )}
        </div>

        {/* Endpoint */}
        <div className="p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low">
          <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">API Base URL</label>
          <div className="flex items-center gap-3 mt-2">
            <code className="text-body-md text-on-surface font-mono bg-surface-container-high px-3 py-1.5 rounded-lg flex-1 truncate">
              https://api.midsite.id/v1/tenant/{tenantId.slice(0, 8)}...
            </code>
          </div>
          <p className="text-label-sm text-on-surface-variant mt-2">
            Gunakan header: <code className="bg-surface-container-high px-1.5 py-0.5 rounded text-label-sm font-mono">Authorization: Bearer YOUR_API_KEY</code>
          </p>
        </div>

        {/* Actions */}
        <form action={regenerateApiKeyAction}>
          <input type="hidden" name="tenant_id" value={tenantId} />
          <button
            type="submit"
            className="px-4 py-2 rounded-full border border-outline-variant text-body-sm text-on-surface-variant hover:border-primary hover:text-primary transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span>
            {key ? "Regenerate Key" : "Generate API Key"}
          </button>
        </form>
      </div>
    </div>
  );
}
