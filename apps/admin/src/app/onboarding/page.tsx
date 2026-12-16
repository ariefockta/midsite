"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createTenantAction } from "./actions";
import { PLANS as PLAN_CONFIG, PLAN_ORDER, getPlanFeatureLabels, normalizePlanId } from "@midsite/shared/plans";

type PlanId = "starter" | "pro" | "business";

const STORE_TYPE_OPTIONS: { value: "ecommerce" | "affiliate" | "dropship"; name: string; desc: string; icon: string }[] = [
  { value: "ecommerce", name: "Jual Produk Sendiri", desc: "Gunakan katalog dan kelola stok produk Anda.", icon: "storefront" },
  { value: "affiliate", name: "Affiliate", desc: "Promosikan produk pihak lain, dapat komisi.", icon: "link" },
  { value: "dropship", name: "Dropship", desc: "Jual tanpa stok, supplier yang mengirim.", icon: "local_shipping" },
];

const ONBOARDING_INPUT_CLASS = "h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-body-md outline-none transition-all focus:ring-2 focus:ring-primary";
const ONBOARDING_PRIMARY_BUTTON_CLASS = "inline-flex h-[46px] w-full items-center justify-center rounded-full bg-primary px-6 text-body-md font-semibold text-on-primary shadow-card transition-all hover:bg-primary-container sm:min-w-[184px] sm:w-auto";

const PLANS = PLAN_ORDER.map((code) => {
  const plan = PLAN_CONFIG[code];
  return {
    code: plan.id,
    name: plan.name,
    price: plan.priceIdr === 0 ? "Gratis" : `Rp${plan.priceIdr.toLocaleString("id-ID")}/bln`,
    desc: plan.tagline,
    features: getPlanFeatureLabels(plan.id).slice(0, 4),
    recommended: plan.id === "pro",
  };
});

function getInitialPlan(plan: string | null) {
  return normalizePlanId(plan ?? "starter") as PlanId;
}

export default function OnboardingPage() {
  const searchParams = useSearchParams();
  const initialPlan = getInitialPlan(searchParams.get("plan"));
  const cameFromLanding = Boolean(searchParams.get("plan"));

  const [step, setStep] = useState(0);
  const [tenantMode, setTenantMode] = useState<"ecommerce" | "landingpage">("ecommerce");
  const [storeType, setStoreType] = useState<"ecommerce" | "affiliate" | "dropship">("ecommerce");
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [storeName, setStoreName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [selectedPlan, setSelectedPlan] = useState(initialPlan);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [whatsappSameAsPhone, setWhatsappSameAsPhone] = useState(true);

  const selectedPlanConfig = PLAN_CONFIG[selectedPlan];

  const subdomainRegex = /^[a-z0-9][a-z0-9-]{1,18}[a-z0-9]$/;
  const isSubdomainValid = subdomain.length >= 3 && subdomain.length <= 20 && subdomainRegex.test(subdomain);

  function handleStoreName(value: string) {
    setStoreName(value);
    setSubdomain(
      value
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 20),
    );
  }

  function handleStep1Next() {
    if (!ownerName.trim()) return setError("Nama owner wajib diisi");
    if (!storeName.trim()) return setError("Nama toko wajib diisi");
    if (!/^(\+62|62|0)[0-9]{8,13}$/.test(ownerPhone.replace(/[\s-]/g, ""))) return setError("Nomor telepon owner belum valid");
    if (!isSubdomainValid) return setError("Subdomain harus 3-20 karakter, huruf kecil, angka, atau strip");
    setError(null);
    setStep(2);
  }

  function submitOnboarding() {
    setError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("store_name", storeName.trim());
      fd.set("owner_name", ownerName.trim());
      fd.set("owner_phone", ownerPhone.trim());
      fd.set("subdomain", subdomain);
      fd.set("plan_code", selectedPlan);
      fd.set("template_id", tenantMode === "landingpage" ? "landingpage" : "lentera");
      fd.set("tenant_mode", tenantMode);
      fd.set("store_type", storeType);
      // WhatsApp number for Starter plan CTA
      const waNumber = whatsappSameAsPhone ? ownerPhone.trim() : whatsappNumber.trim();
      if (waNumber) fd.set("whatsapp_number", waNumber);

      const result = await createTenantAction(fd);
      if (!result.ok) {
        setError(result.error ?? "Terjadi kesalahan");
        return;
      }
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl;
        return;
      }
      setStep(4);
    });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-surface to-surface-container-low px-3 py-3 sm:px-6 sm:py-5 lg:overflow-hidden">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-6xl flex-col gap-3 pb-8 sm:min-h-[calc(100vh-2.5rem)] lg:h-[calc(100vh-2.5rem)] lg:pb-0">
        <div className="flex shrink-0 flex-col gap-3 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest px-4 py-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-label-sm font-semibold uppercase tracking-widest text-primary">Onboarding Midsite</p>
            <h1 className="truncate text-title-md font-bold text-on-surface sm:text-title-lg">Buat toko dan aktifkan paket</h1>
          </div>
          <Progress step={step} />
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3">
          <div className="min-h-0 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 shadow-card sm:p-5 lg:overflow-y-auto">
            {step === 0 && (
              <section className="flex min-h-full flex-col lg:h-full">
                <StepHeader icon="rocket_launch" title="Pilih format toko" desc="Pilih tampilan toko. Model bisnisnya bisa dipilih pada langkah Data." />
                <div className="grid flex-1 content-start gap-4 md:grid-cols-2 lg:content-center">
                  <button
                    type="button"
                    onClick={() => { setTenantMode("ecommerce"); setStep(1); }}
                    className={`rounded-2xl border-2 p-6 text-left transition-all hover:border-primary/60 ${tenantMode === "ecommerce" ? "border-primary bg-primary/5" : "border-outline-variant/30"}`}
                  >
                    <span className="material-symbols-outlined text-[40px] text-primary">storefront</span>
                    <h3 className="mt-4 text-title-lg font-bold">Toko Online</h3>
                    <p className="mt-2 text-body-md text-on-surface-variant">Multi produk, katalog, kategori, checkout. Cocok untuk toko dengan banyak item.</p>
                    <ul className="mt-4 space-y-1 text-label-sm text-on-surface-variant">
                      <li className="flex items-center gap-2"><span className="text-primary">✓</span> Banyak produk & kategori</li>
                      <li className="flex items-center gap-2"><span className="text-primary">✓</span> Storefront dengan halaman Shop</li>
                      <li className="flex items-center gap-2"><span className="text-primary">✓</span> Template toko dikelola nanti di Admin</li>
                    </ul>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTenantMode("landingpage"); setStep(1); }}
                    className={`rounded-2xl border-2 p-6 text-left transition-all hover:border-primary/60 ${tenantMode === "landingpage" ? "border-primary bg-primary/5" : "border-outline-variant/30"}`}
                  >
                    <span className="material-symbols-outlined text-[40px] text-secondary">web</span>
                    <h3 className="mt-4 text-title-lg font-bold">Landing Page Satu Produk</h3>
                    <p className="mt-2 text-body-md text-on-surface-variant">Satu halaman penjualan yang berfokus mengarahkan pengunjung untuk memesan.</p>
                    <ul className="mt-4 space-y-1 text-label-sm text-on-surface-variant">
                      <li className="flex items-center gap-2"><span className="text-secondary">✓</span> 7 section persuasif</li>
                      <li className="flex items-center gap-2"><span className="text-secondary">✓</span> Countdown timer & scarcity</li>
                      <li className="flex items-center gap-2"><span className="text-secondary">✓</span> CTA langsung ke WhatsApp</li>
                    </ul>
                  </button>
                </div>
              </section>
            )}

            {step === 1 && (
              <section className="flex min-h-full flex-col lg:h-full">
                <StepHeader icon="storefront" title="Data toko" desc="Isi informasi utama tenant. Akun pertama otomatis menjadi Owner." />
                <div className="grid min-h-0 flex-1 content-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(340px,0.7fr)] lg:items-center lg:gap-6">
                  <div className="grid content-start gap-3 sm:grid-cols-2">
                    <Field label="Nama Owner">
                      <input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Nama pemilik toko" className={ONBOARDING_INPUT_CLASS} />
                    </Field>
                    <Field label="Nomor Telepon Owner">
                      <input type="tel" value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} placeholder="08xxxxxxxxxx" className={ONBOARDING_INPUT_CLASS} />
                    </Field>
                    <Field label="Nama Toko">
                      <input value={storeName} onChange={(e) => handleStoreName(e.target.value)} placeholder="Lentera Home" className={ONBOARDING_INPUT_CLASS} />
                    </Field>
                    <Field label="Subdomain">
                      <div className="flex h-12 overflow-hidden rounded-xl border border-outline-variant focus-within:ring-2 focus-within:ring-primary">
                        <input
                          value={subdomain}
                          onChange={(e) => setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 20))}
                          placeholder="lentera-home"
                          className="h-full min-w-0 flex-1 bg-surface-container-lowest px-4 text-body-md outline-none"
                        />
                        <span className="flex h-full items-center border-l border-outline-variant bg-surface-container px-3 text-body-sm text-on-surface-variant">.midsite.id</span>
                      </div>
                      {subdomain && (
                        <p className={`mt-1 text-label-sm ${isSubdomainValid ? "text-tertiary" : "text-error"}`}>
                          {isSubdomainValid ? `${subdomain}.midsite.id tersedia` : "Minimal 3 karakter, huruf kecil, angka, atau strip"}
                        </p>
                      )}
                    </Field>
                  </div>
                  <div className="min-w-0 shrink-0">
                    <p className="mb-1 block text-body-sm font-semibold">Model Bisnis</p>
                    <p className="mb-1 text-label-sm text-on-surface-variant">Pilih cara Anda berjualan, bukan format toko.</p>
                    <div className="grid gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
                      {STORE_TYPE_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setStoreType(option.value)}
                          aria-pressed={storeType === option.value}
                          className={`flex items-start gap-3 rounded-xl border-2 p-1.5 text-left transition-all hover:border-primary/60 ${storeType === option.value ? "border-primary bg-primary/5" : "border-outline-variant/30"}`}
                        >
                          <span className="material-symbols-outlined mt-0.5 shrink-0 text-[22px] text-primary">{option.icon}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-body-sm font-semibold">{option.name}</span>
                            <span className="mt-0.5 block text-label-sm text-on-surface-variant">{option.desc}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <StepFooter error={error}>
                  <button onClick={handleStep1Next} disabled={!ownerName || !ownerPhone || !storeName || !subdomain} className={`${ONBOARDING_PRIMARY_BUTTON_CLASS} disabled:cursor-not-allowed disabled:opacity-50`}>
                    Lanjut pilih paket
                  </button>
                </StepFooter>
              </section>
            )}

            {step === 2 && (
              <section className="flex min-h-full flex-col lg:h-full">
                <StepHeader icon="workspace_premium" title="Pilih paket" desc={cameFromLanding ? "Paket yang Anda klik di landing sudah otomatis dipilih. Anda masih bisa menggantinya sebelum checkout." : "Pilih paket awal untuk tenant Anda. Anda masih bisa upgrade kapan saja."} />
                <div className="grid min-h-0 flex-1 content-start gap-3 md:grid-cols-3">
                  {PLANS.map((plan) => (
                    <button
                      key={plan.code}
                      type="button"
                      onClick={() => setSelectedPlan(plan.code as PlanId)}
                      className={`relative rounded-2xl border p-3 text-left transition-all ${selectedPlan === plan.code ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-outline-variant/30 hover:border-primary/60"}`}
                    >
                      <div className="mb-2 flex min-h-5 items-center justify-between gap-2">
                        {cameFromLanding && initialPlan === plan.code ? <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-on-primary">Dari landing</span> : <span />}
                        {plan.recommended && <span className="rounded-full bg-tertiary px-2 py-0.5 text-[10px] font-bold text-on-tertiary">Populer</span>}
                      </div>
                      <h3 className="text-title-md font-bold">{plan.name}</h3>
                      <p className="mt-1 text-title-lg font-bold text-primary">{plan.price}</p>
                      <p className="mt-1 text-body-sm text-on-surface-variant md:min-h-6 lg:text-label-sm">{plan.desc}</p>
                      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 md:block md:space-y-0.5">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex items-center gap-1 text-label-sm text-on-surface-variant">
                            <span className="material-symbols-outlined text-[14px] text-tertiary">check</span>
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </button>
                  ))}
                </div>
                <StepFooter error={error}>
                  <button onClick={() => setStep(1)} className="w-full rounded-full border border-outline-variant px-6 py-3 text-body-md font-semibold text-on-surface transition-all hover:bg-surface-container sm:w-auto">Kembali</button>
                  <button onClick={() => setStep(3)} className={ONBOARDING_PRIMARY_BUTTON_CLASS}>Lanjut ringkasan</button>
                </StepFooter>
              </section>
            )}

            {step === 3 && (
              <section className="flex min-h-full flex-col lg:h-full">
                <StepHeader icon="fact_check" title="Ringkasan onboarding" desc="Periksa ulang paket dan data toko sebelum membuat tenant." />
                <div className="grid min-h-0 flex-1 content-start gap-1 lg:grid-cols-2">
                  <SummaryPanel title="Data toko">
                    <SummaryItem label="Nama toko" value={storeName || "Belum diisi"} />
                    <SummaryItem label="Subdomain" value={subdomain ? `${subdomain}.midsite.id` : "Belum diisi"} />
                    <SummaryItem label="Owner" value={ownerName || "Belum diisi"} />
                    <SummaryItem label="Telepon owner" value={ownerPhone || "Belum diisi"} />
                  </SummaryPanel>
                  <SummaryPanel title="Paket">
                    <SummaryItem label="Paket" value={selectedPlanConfig.name} hint={cameFromLanding ? "Dari landing page" : undefined} />
                    <SummaryItem label="Harga" value={selectedPlanConfig.priceIdr === 0 ? "Gratis" : `Rp${selectedPlanConfig.priceIdr.toLocaleString("id-ID")}/bulan`} />
                    <SummaryItem label="Status awal" value={selectedPlanConfig.priceIdr > 0 ? "Menunggu pembayaran" : "Aktif"} />
                  </SummaryPanel>
                  {selectedPlan === "starter" && (
                    <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-low p-2 lg:col-span-2">
                      <h3 className="text-body-md font-semibold text-on-surface flex items-center gap-2">
                        <span className="material-symbols-outlined text-[20px] text-primary">chat</span>
                        Nomor WhatsApp untuk Pesan Produk
                      </h3>
                      <label className="mt-1 flex items-center gap-3 cursor-pointer">
                        <input type="checkbox" checked={whatsappSameAsPhone} onChange={(e) => setWhatsappSameAsPhone(e.target.checked)} className="w-4 h-4 rounded accent-primary" />
                        <span className="text-body-md text-on-surface">Sama dengan nomor telepon owner</span>
                      </label>
                      {!whatsappSameAsPhone && (
                        <input
                          value={whatsappNumber}
                          onChange={(e) => setWhatsappNumber(e.target.value)}
                          placeholder="628xxxxxxxxxx"
                          inputMode="tel"
                          className="mt-3 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md outline-none transition-all focus:ring-2 focus:ring-primary"
                        />
                      )}
                    </div>
                  )}
                </div>
                <StepFooter error={error} compact>
                  <button onClick={() => setStep(2)} className="w-full rounded-full border border-outline-variant px-6 py-3 text-body-md font-semibold text-on-surface transition-all hover:bg-surface-container sm:w-auto">Kembali</button>
                  <button onClick={submitOnboarding} disabled={isPending} className={`${ONBOARDING_PRIMARY_BUTTON_CLASS} disabled:cursor-not-allowed disabled:opacity-50`}>
                    {isPending ? "Memproses..." : selectedPlanConfig.priceIdr > 0 ? `Bayar ${selectedPlanConfig.name}` : "Buat Toko Gratis"}
                  </button>
                </StepFooter>
              </section>
            )}

            {step === 4 && (
              <section className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-tertiary-container/20">
                  <span className="material-symbols-outlined text-[36px] text-tertiary">check_circle</span>
                </div>
                <h2 className="mt-4 text-headline-sm font-bold">Toko Anda siap</h2>
                <p className="mt-2 max-w-md text-body-md text-on-surface-variant">
                  {storeName} dibuat sebagai paket {selectedPlanConfig.name}. Template toko dikelola nanti di halaman Admin.
                </p>
                <div className="mt-5 flex w-full max-w-md flex-col gap-3 sm:flex-row sm:justify-center">
                  <Link href="/" className="rounded-full bg-primary px-6 py-3 text-body-md font-semibold text-on-primary shadow-card transition-all hover:bg-primary-container">Buka Dashboard</Link>
                  <a href={`http://${subdomain}.localhost:3000`} target="_blank" rel="noreferrer" className="rounded-full border border-outline-variant px-6 py-3 text-body-md font-semibold text-on-surface transition-all hover:bg-surface-container">Lihat Storefront</a>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <div className="flex max-w-full items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
      {["Format", "Data", "Paket", "Ringkasan"].map((label, index) => {
        const current = index;
        return (
          <div key={label} className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-label-sm ${step >= current ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface-variant"}`}>
            <span className="font-bold">{index + 1}</span>
            <span className="hidden sm:inline">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function StepHeader({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="mb-3 flex shrink-0 items-start gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <span className="material-symbols-outlined">{icon}</span>
      </div>
      <div>
        <h2 className="text-title-lg font-bold">{title}</h2>
        <p className="text-body-sm text-on-surface-variant">{desc}</p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-body-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}

function StepFooter({ error, children, compact = false }: { error: string | null; children: React.ReactNode; compact?: boolean }) {
  return (
    <div className={`sticky bottom-0 -mx-4 flex shrink-0 flex-col border-t border-outline-variant/20 bg-surface-container-lowest px-4 sm:-mx-5 sm:px-5 lg:mx-0 lg:px-0 ${compact ? "mt-1 gap-2 pb-1 pt-2" : "mt-3 gap-3 pb-2 pt-3"}`}>
      {error && <p className="rounded-xl border border-error/20 bg-error-container/10 px-4 py-2 text-body-sm text-error">{error}</p>}
      <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">{children}</div>
    </div>
  );
}

function SummaryPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-3 shadow-sm">
      <h3 className="text-title-md font-bold text-on-surface">{title}</h3>
      <div className="mt-2 divide-y divide-outline-variant/20 text-body-sm">{children}</div>
    </div>
  );
}

function SummaryItem({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 py-1 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">{label}</p>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <p className="font-semibold sm:text-right">{value}</p>
        {hint && <span className="rounded-full bg-tertiary-container/20 px-2 py-1 text-[10px] font-semibold text-tertiary">{hint}</span>}
      </div>
    </div>
  );
}
