import { PLAN_ORDER, PLANS, getPlanFeatureLabels } from "@midsite/shared/plans";
import { formatRupiah } from "@/lib/utils";

export default function PlansPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-headline-md font-bold text-on-surface">Paket & Kuota</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">Konfigurasi ini sama dengan paket pada landing page dan merchant admin.</p>
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        {PLAN_ORDER.map((code) => {
          const plan = PLANS[code];
          return (
            <article key={plan.id} className={`rounded-2xl border bg-surface-container-lowest p-6 shadow-card ${plan.id === "pro" ? "border-primary" : "border-outline-variant/30"}`}>
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="text-title-lg font-bold">{plan.name}</h2><p className="mt-1 text-body-sm text-on-surface-variant">{plan.tagline}</p></div>
                {plan.id === "pro" && <span className="rounded-full bg-primary/10 px-3 py-1 text-label-sm font-bold text-primary">Populer</span>}
              </div>
              <p className="mt-5 text-headline-md font-bold text-primary">{plan.priceIdr === 0 ? "Gratis" : `${formatRupiah(plan.priceIdr)}/bln`}</p>
              <div className="mt-5 space-y-2">{getPlanFeatureLabels(plan.id).map((feature) => <p key={feature} className="flex gap-2 text-body-md text-on-surface-variant"><span className="material-symbols-outlined text-[18px] text-tertiary">check_circle</span>{feature}</p>)}</div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
