import { getTenantQuota } from "@/lib/quota";
import { formatRupiah } from "@/lib/utils";
import { getCurrentTenantContext } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { BillingClient } from "./billing-client";
import { PLANS as PLAN_CONFIGS, PLAN_ORDER, getPlanFeatureLabels, normalizePlanId } from "@midsite/shared/plans";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

async function getSubscription(tenantId: string) {
  const res = await fetch(
    `${POSTGREST_URL}/subscription?tenant_id=eq.${tenantId}&select=*&order=created_at.desc&limit=1`,
    {
      headers: {
        "Content-Type": "application/json",
        ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
      },
      cache: "no-store",
    },
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] ?? null;
}

const PLANS = PLAN_ORDER.map((code) => PLAN_CONFIGS[code]).map((plan) => ({
  code: plan.id,
  name: plan.name,
  price: plan.priceIdr,
  maxProducts: plan.maxProducts,
  maxStaff: plan.maxStaff,
  features: getPlanFeatureLabels(plan.id),
}));

export default async function BillingPage() {
  const ctx = await getCurrentTenantContext();
  if (ctx.role !== "owner") {
    redirect("/");
  }

  const tenant = ctx.tenant;
  const subscription = tenant ? await getSubscription(tenant.id) : null;
  const currentPlanCode = normalizePlanId(subscription?.plan_code ?? "starter");
  const quota = tenant ? await getTenantQuota(tenant.id) : null;

  const currentPlan = PLANS.find((p) => p.code === currentPlanCode) ?? PLANS[0];
  if (!currentPlan) {
    throw new Error("Default billing plan is not configured");
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-headline-md text-on-surface">Billing & Subscription</h1>
        <p className="text-body-md text-on-surface-variant mt-1">Kelola paket dan metode pembayaran.</p>
      </div>

      {/* Current Plan */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-container/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-[24px] fill">workspace_premium</span>
            </div>
            <div>
              <p className="text-title-lg text-on-surface font-bold">
                Paket {currentPlan.name}
              </p>
              <p className="text-body-md text-on-surface-variant">
                {currentPlan.price === 0 ? "Gratis" : `${formatRupiah(currentPlan.price)}/bulan`}
                {" · "}Tenant: {tenant?.name ?? "—"}
              </p>
            </div>
          </div>
          <span className="px-4 py-1.5 rounded-full bg-tertiary-container/20 text-tertiary text-label-sm font-label font-medium">
            {subscription?.status === "pending_payment" ? "Menunggu Pembayaran" : subscription?.status ?? "Active"}
          </span>
        </div>

        {subscription?.status === "pending_payment" && (
          <div className="mt-5 rounded-xl border border-secondary/30 bg-secondary-container/10 p-4 text-body-md text-on-surface">
            Paket {currentPlan.name} sudah dipilih saat onboarding, tetapi belum aktif karena pembayaran belum dikonfirmasi.
            Selesaikan pembayaran atau buka ulang link checkout dari riwayat transaksi.
          </div>
        )}

        {/* Usage Stats */}
        {quota && (
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <UsageStat
              label="Produk"
              used={quota.productCount}
              max={currentPlan.maxProducts}
            />
            <UsageStat
              label="Staff"
              used={quota.staffCount}
              max={currentPlan.maxStaff}
            />
            <div className="p-3 rounded-xl border border-outline-variant/20 bg-surface-container-low">
              <p className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Plan ID</p>
              <p className="text-body-lg text-on-surface font-semibold mt-1">{quota.plan.name}</p>
            </div>
            <div className="p-3 rounded-xl border border-outline-variant/20 bg-surface-container-low">
              <p className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Status</p>
              <p className="text-body-lg text-on-surface font-semibold mt-1 capitalize">
                {subscription?.status === "pending_payment" ? "menunggu pembayaran" : subscription?.status ?? "active"}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Plan Comparison + Upgrade/Downgrade */}
      <BillingClient
        tenantId={tenant?.id ?? ""}
        currentPlanCode={currentPlanCode}
        plans={PLANS}
      />

      {/* Payment method — only show for paid plans */}
      {currentPlanCode !== "starter" && (
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
        <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">credit_card</span>
          Metode Pembayaran
        </h2>
        <p className="text-body-md text-on-surface-variant">
          Pembayaran otomatis via Midtrans akan dikonfigurasi setelah integrasi selesai.
        </p>
      </div>
      )}
    </div>
  );
}

function UsageStat({ label, used, max }: { label: string; used: number; max: number }) {
  const maxLabel = max === -1 ? "∞" : String(max);
  const percentage = max === -1 ? 0 : Math.min((used / max) * 100, 100);
  const isNearLimit = max !== -1 && percentage >= 80;

  return (
    <div className="p-3 rounded-xl border border-outline-variant/20 bg-surface-container-low">
      <p className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">{label}</p>
      <p className={`text-body-lg font-semibold mt-1 ${isNearLimit ? "text-error" : "text-on-surface"}`}>
        {used} / {maxLabel}
      </p>
      {max !== -1 && (
        <div className="mt-2 h-1.5 rounded-full bg-surface-container-high overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${isNearLimit ? "bg-error" : "bg-primary"}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      )}
    </div>
  );
}
