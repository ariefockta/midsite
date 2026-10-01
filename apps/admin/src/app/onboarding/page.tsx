"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createTenantAction } from "./actions";
import { PLANS as PLAN_CONFIG, PLAN_ORDER, getPlanFeatureLabels, normalizePlanId } from "@midsite/shared/plans";
import { STOREFRONT_TEMPLATES, templatesForPlan } from "@midsite/shared/templates";

type PlanId = "starter" | "pro" | "business";

const STORE_TYPE_OPTIONS: { value: "ecommerce" | "affiliate" | "dropship"; name: string; desc: string; icon: string }[] = [
  { value: "ecommerce", name: "Ecommerce", desc: "Jual produk sendiri dengan katalog & stok.", icon: "storefront" },
  { value: "affiliate", name: "Affiliate", desc: "Promosikan produk pihak lain, dapat komisi.", icon: "link" },
  { value: "dropship", name: "Dropship", desc: "Jual tanpa stok, supplier yang mengirim.", icon: "local_shipping" },
];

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

const TEMPLATE_PREVIEWS: Record<string, { accent: string; bg: string; text: string }> = {
  lentera: { accent: "bg-[#00535b]", bg: "bg-[#f7fbfb]", text: "text-[#00535b]" },
  nusantara: { accent: "bg-[#8e4e14]", bg: "bg-[#fff8ed]", text: "text-[#8e4e14]" },
  kopi: { accent: "bg-[#4a2c1a]", bg: "bg-[#fbf5ee]", text: "text-[#4a2c1a]" },
  tekno: { accent: "bg-cyan-300", bg: "bg-[#070b12]", text: "text-cyan-300" },
  alam: { accent: "bg-[#2f7d32]", bg: "bg-[#f5fbf4]", text: "text-[#2f7d32]" },
};

function getInitialPlan(plan: string | null) {
  return normalizePlanId(plan ?? "starter") as PlanId;
}

export default function OnboardingPage() {
  const searchParams = useSearchParams();
  const initialPlan = getInitialPlan(searchParams.get("plan"));
  const initialTemplate = searchParams.get("template") || "lentera";
  const cameFromLanding = Boolean(searchParams.get("plan"));

  const [step, setStep] = useState(0);
  const [tenantMode, setTenantMode] = useState<"ecommerce" | "landingpage">("ecommerce");
  const [storeType, setStoreType] = useState<"ecommerce" | "affiliate" | "dropship">("ecommerce");
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [storeName, setStoreName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [selectedPlan, setSelectedPlan] = useState(initialPlan);
  const [selectedTemplate, setSelectedTemplate] = useState(initialTemplate);
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [whatsappSameAsPhone, setWhatsappSameAsPhone] = useState(true);

  const allowedTemplates = useMemo(() => templatesForPlan(selectedPlan), [selectedPlan]);
  const selectedPlanConfig = PLAN_CONFIG[selectedPlan];
  const selectedTemplateConfig = STOREFRONT_TEMPLATES.find((template) => template.id === selectedTemplate) ?? STOREFRONT_TEMPLATES[0]!;

  useEffect(() => {
    if (!allowedTemplates.some((template) => template.id === selectedTemplate)) {
      setSelectedTemplate("lentera");
    }
  }, [allowedTemplates, selectedTemplate]);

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
      fd.set("template_id", tenantMode === "landingpage" ? "landingpage" : selectedTemplate);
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
      setStep(5);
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
          <div className="min-h-0 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 shadow-card sm:p-5 lg:overflow-hidden">
            {step === 0 && (
              <section className="flex min-h-full flex-col lg:h-full">
                <StepHeader icon="rocket_launch" title="Pilih jenis toko" desc="Midsite mendukung dua jenis bisnis online. Pilih yang sesuai kebutuhan Anda." />
                <div className="grid flex-1 content-start gap-4 md:grid-cols-2 lg:content-center">
                  <button
                    type="button"
                    onClick={() => { setTenantMode("ecommerce"); setStep(1); }}
                    className={`rounded-2xl border-2 p-6 text-left transition-all hover:border-primary/60 ${tenantMode === "ecommerce" ? "border-primary bg-primary/5" : "border-outline-variant/30"}`}
                  >
                    <span className="material-symbols-outlined text-[40px] text-primary">storefront</span>
                    <h3 className="mt-4 text-title-lg font-bold">Toko Online (E-commerce)</h3>
                    <p className="mt-2 text-body-md text-on-surface-variant">Multi produk, katalog, kategori, checkout. Cocok untuk toko dengan banyak item.</p>
                    <ul className="mt-4 space-y-1 text-label-sm text-on-surface-variant">
                      <li className="flex items-center gap-2"><span className="text-primary">✓</span> Banyak produk & kategori</li>
                      <li className="flex items-center gap-2"><span className="text-primary">✓</span> Storefront dengan halaman Shop</li>
                      <li className="flex items-center gap-2"><span className="text-primary">✓</span> 5 template pilihan</li>
                    </ul>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTenantMode("landingpage"); setStep(1); }}
                    className={`rounded-2xl border-2 p-6 text-left transition-all hover:border-primary/60 ${tenantMode === "landingpage" ? "border-primary bg-primary/5" : "border-outline-variant/30"}`}
                  >
                    <span className="material-symbols-outlined text-[40px] text-secondary">web</span>
                    <h3 className="mt-4 text-title-lg font-bold">Landing Page (Dropshipper)</h3>
                    <p className="mt-2 text-body-md text-on-surface-variant">Satu produk, satu halaman, high-converting. Cocok untuk digital product & dropship.</p>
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
                <div className="grid flex-1 content-start gap-3 sm:grid-cols-2 lg:content-center">
                  <Field label="Nama Owner">
                    <input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Nama pemilik toko" className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md outline-none transition-all focus:ring-2 focus:ring-primary" />
                  </Field>
                  <Field label="Nomor Telepon Owner">
                    <input type="tel" value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} placeholder="08xxxxxxxxxx" className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md outline-none transition-all focus:ring-2 focus:ring-primary" />
                  </Field>
                  <Field label="Nama Toko">
                    <input value={storeName} onChange={(e) => handleStoreName(e.target.value)} placeholder="Lentera Home" className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md outline-none transition-all focus:ring-2 focus:ring-primary" />
                  </Field>
                  <Field label="Subdomain">
                    <div className="flex overflow-hidden rounded-xl border border-outline-variant focus-within:ring-2 focus-within:ring-primary">
                      <input
                        value={subdomain}
                        onChange={(e) => setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 20))}
                        placeholder="lentera-home"
                        className="min-w-0 flex-1 bg-surface-container-lowest px-4 py-3 text-body-md outline-none"
                      />
                      <span className="border-l border-outline-variant bg-surface-container px-3 py-3 text-body-sm text-on-surface-variant">.midsite.id</span>
                    </div>
                    {subdomain && (
                      <p className={`mt-1 text-label-sm ${isSubdomainValid ? "text-tertiary" : "text-error"}`}>
                        {isSubdomainValid ? `${subdomain}.midsite.id tersedia` : "Minimal 3 karakter, huruf kecil, angka, atau strip"}
                      </p>
                    )}
                  </Field>
                </div>
                <div className="mt-4 shrink-0">
                  <p className="mb-1 block text-body-sm font-semibold">Jenis Bisnis Toko</p>
                  <p className="mb-2 text-label-sm text-on-surface-variant">Menentukan alur bisnis toko Anda. Berbeda dari template tampilan.</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {STORE_TYPE_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setStoreType(option.value)}
                        className={`rounded-xl border-2 p-3 text-left transition-all hover:border-primary/60 ${storeType === option.value ? "border-primary bg-primary/5" : "border-outline-variant/30"}`}
                      >
                        <span className="material-symbols-outlined text-[24px] text-primary">{option.icon}</span>
                        <p className="mt-1 text-body-md font-semibold">{option.name}</p>
                        <p className="mt-0.5 text-label-sm text-on-surface-variant">{option.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
                <StepFooter error={error}>
                  <button onClick={handleStep1Next} disabled={!ownerName || !ownerPhone || !storeName || !subdomain} className="w-full rounded-full bg-primary px-6 py-3 text-body-md font-semibold text-on-primary shadow-card transition-all hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
                    Lanjut pilih paket
                  </button>
                </StepFooter>
              </section>
            )}

            {step === 2 && (
              <section className="flex min-h-full flex-col lg:h-full">
                <StepHeader icon="workspace_premium" title="Pilih paket" desc={cameFromLanding ? "Paket yang Anda klik di landing sudah otomatis dipilih. Anda masih bisa menggantinya sebelum checkout." : "Pilih paket awal untuk tenant Anda. Anda masih bisa upgrade kapan saja."} />
                <div className="grid flex-1 content-start gap-3 md:grid-cols-3 lg:content-center">
                  {PLANS.map((plan) => (
                    <button
                      key={plan.code}
                      type="button"
                      onClick={() => setSelectedPlan(plan.code as PlanId)}
                      className={`relative rounded-2xl border p-4 text-left transition-all ${selectedPlan === plan.code ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-outline-variant/30 hover:border-primary/60"}`}
                    >
                      <div className="mb-3 flex min-h-6 items-center justify-between gap-2">
                        {cameFromLanding && initialPlan === plan.code ? <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-on-primary">Dari landing</span> : <span />}
                        {plan.recommended && <span className="rounded-full bg-tertiary px-2 py-0.5 text-[10px] font-bold text-on-tertiary">Populer</span>}
                      </div>
                      <h3 className="text-title-md font-bold">{plan.name}</h3>
                      <p className="mt-1 text-title-lg font-bold text-primary">{plan.price}</p>
                      <p className="mt-1 text-body-sm text-on-surface-variant md:min-h-10">{plan.desc}</p>
                      <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 md:block md:space-y-1">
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
                  <button onClick={() => setStep(tenantMode === "landingpage" ? 4 : 3)} className="w-full rounded-full bg-primary px-6 py-3 text-body-md font-semibold text-on-primary shadow-card transition-all hover:bg-primary-container sm:w-auto">{tenantMode === "landingpage" ? "Lanjut ringkasan" : "Lanjut pilih template"}</button>
                </StepFooter>
              </section>
            )}

            {step === 3 && (
              <section className="flex min-h-full flex-col lg:h-full">
                <StepHeader icon="palette" title="Pilih template" desc="Preview dibuat seperti studio storefront agar tampilan awal toko lebih mudah dibayangkan." />
                <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[280px_1fr] lg:overflow-hidden">
                  <div className="flex gap-2 overflow-x-auto pb-2 lg:grid lg:content-start lg:overflow-y-auto lg:overflow-x-hidden lg:pb-0 lg:pr-1">
                    {STOREFRONT_TEMPLATES.map((template) => {
                      const allowed = allowedTemplates.some((item) => item.id === template.id);
                      return (
                        <button
                          key={template.id}
                          type="button"
                          disabled={!allowed}
                          onClick={() => setSelectedTemplate(template.id)}
                          className={`min-w-[180px] rounded-xl border p-3 text-left transition-all disabled:cursor-not-allowed disabled:opacity-40 lg:min-w-0 ${selectedTemplate === template.id ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-outline-variant/30 hover:border-primary/50"}`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-body-md font-semibold">{template.name}</p>
                              <p className="text-label-sm text-on-surface-variant">{template.description}</p>
                            </div>
                            {!allowed && <span className="rounded-full bg-surface-container px-2 py-1 text-[10px] text-on-surface-variant">Upgrade</span>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <TemplatePreview templateId={selectedTemplate} storeName={storeName || "Nama Toko"} mode={previewMode} onModeChange={setPreviewMode} />
                </div>
                <StepFooter error={error}>
                  <button onClick={() => setStep(2)} className="w-full rounded-full border border-outline-variant px-6 py-3 text-body-md font-semibold text-on-surface transition-all hover:bg-surface-container sm:w-auto">Kembali</button>
                  <button onClick={() => setStep(4)} className="w-full rounded-full bg-primary px-6 py-3 text-body-md font-semibold text-on-primary shadow-card transition-all hover:bg-primary-container sm:w-auto">Lanjut ringkasan</button>
                </StepFooter>
              </section>
            )}

            {step === 4 && (
              <section className="flex min-h-full flex-col lg:h-full">
                <StepHeader icon="fact_check" title="Ringkasan onboarding" desc="Periksa ulang paket, template, dan data toko sebelum membuat tenant." />
                <div className="grid flex-1 content-start gap-3 lg:grid-cols-2 lg:content-center">
                  <SummaryPanel title="Data toko">
                    <SummaryItem label="Nama toko" value={storeName || "Belum diisi"} />
                    <SummaryItem label="Subdomain" value={subdomain ? `${subdomain}.midsite.id` : "Belum diisi"} />
                    <SummaryItem label="Owner" value={ownerName || "Belum diisi"} />
                    <SummaryItem label="Telepon owner" value={ownerPhone || "Belum diisi"} />
                  </SummaryPanel>
                  <SummaryPanel title="Paket & template">
                    <SummaryItem label="Paket" value={selectedPlanConfig.name} hint={cameFromLanding ? "Dari landing page" : undefined} />
                    <SummaryItem label="Harga" value={selectedPlanConfig.priceIdr === 0 ? "Gratis" : `Rp${selectedPlanConfig.priceIdr.toLocaleString("id-ID")}/bulan`} />
                    <SummaryItem label="Template" value={selectedTemplateConfig.name} />
                    <SummaryItem label="Status awal" value={selectedPlanConfig.priceIdr > 0 ? "Menunggu pembayaran" : "Aktif"} />
                  </SummaryPanel>
                  {selectedPlan === "starter" && (
                    <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-low p-4 lg:col-span-2">
                      <h3 className="text-body-md font-semibold text-on-surface flex items-center gap-2">
                        <span className="material-symbols-outlined text-[20px] text-primary">chat</span>
                        Nomor WhatsApp untuk Pesan Produk
                      </h3>
                      <p className="mt-1 text-label-sm text-on-surface-variant">Customer akan menghubungi nomor ini saat klik tombol &quot;Pesan via WhatsApp&quot; di produk.</p>
                      <label className="mt-3 flex items-center gap-3 cursor-pointer">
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
                <StepFooter error={error}>
                  <button onClick={() => setStep(3)} className="w-full rounded-full border border-outline-variant px-6 py-3 text-body-md font-semibold text-on-surface transition-all hover:bg-surface-container sm:w-auto">Kembali</button>
                  <button onClick={submitOnboarding} disabled={isPending} className="w-full rounded-full bg-primary px-6 py-3 text-body-md font-semibold text-on-primary shadow-card transition-all hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
                    {isPending ? "Memproses..." : selectedPlanConfig.priceIdr > 0 ? `Bayar ${selectedPlanConfig.name}` : "Buat Toko Gratis"}
                  </button>
                </StepFooter>
              </section>
            )}

            {step === 5 && (
              <section className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-tertiary-container/20">
                  <span className="material-symbols-outlined text-[36px] text-tertiary">check_circle</span>
                </div>
                <h2 className="mt-4 text-headline-sm font-bold">Toko Anda siap</h2>
                <p className="mt-2 max-w-md text-body-md text-on-surface-variant">
                  {storeName} dibuat sebagai paket {selectedPlanConfig.name} dengan template {selectedTemplateConfig.name}.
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
      {["Jenis", "Data", "Paket", "Template", "Ringkasan"].map((label, index) => {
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

function StepFooter({ error, children }: { error: string | null; children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 -mx-4 mt-3 flex shrink-0 flex-col gap-3 border-t border-outline-variant/20 bg-surface-container-lowest px-4 pb-1 pt-3 sm:-mx-5 sm:px-5 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:pb-0">
      {error && <p className="rounded-xl border border-error/20 bg-error-container/10 px-4 py-2 text-body-sm text-error">{error}</p>}
      <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">{children}</div>
    </div>
  );
}

function SummaryPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-4 shadow-sm sm:p-5">
      <h3 className="text-title-md font-bold text-on-surface">{title}</h3>
      <div className="mt-3 divide-y divide-outline-variant/20 text-body-sm">{children}</div>
    </div>
  );
}

function SummaryItem({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <p className="text-label-sm uppercase tracking-wider text-on-surface-variant">{label}</p>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <p className="font-semibold sm:text-right">{value}</p>
        {hint && <span className="rounded-full bg-tertiary-container/20 px-2 py-1 text-[10px] font-semibold text-tertiary">{hint}</span>}
      </div>
    </div>
  );
}

function TemplatePreview({
  templateId,
  storeName,
  mode,
  onModeChange,
}: {
  templateId: string;
  storeName: string;
  mode: "desktop" | "mobile";
  onModeChange: (mode: "desktop" | "mobile") => void;
}) {
  const preview = TEMPLATE_PREVIEWS[templateId] ?? TEMPLATE_PREVIEWS.lentera!;
  const template = STOREFRONT_TEMPLATES.find((item) => item.id === templateId) ?? STOREFRONT_TEMPLATES[0]!;
  const isMobile = mode === "mobile";

  return (
    <div className="flex min-h-[560px] flex-col overflow-hidden rounded-2xl border border-outline-variant/30 bg-surface-container-low shadow-card lg:min-h-0">
      <div className="flex items-center justify-between gap-3 border-b border-outline-variant/20 bg-surface-container-lowest px-4 py-2">
        <div>
          <p className="text-body-sm font-bold text-on-surface">Preview storefront</p>
          <p className="text-label-sm text-on-surface-variant">{template.name} · {template.description}</p>
        </div>
        <div className="flex rounded-lg bg-surface-container p-0.5 text-on-surface-variant">
          <button
            type="button"
            onClick={() => onModeChange("desktop")}
            className={`rounded-md p-1 ${mode === "desktop" ? "bg-surface-container-lowest text-primary shadow-sm" : "hover:text-on-surface"}`}
            aria-label="Preview desktop"
          >
            <span className="material-symbols-outlined text-[18px]">desktop_windows</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange("mobile")}
            className={`rounded-md p-1 ${mode === "mobile" ? "bg-surface-container-lowest text-primary shadow-sm" : "hover:text-on-surface"}`}
            aria-label="Preview mobile"
          >
            <span className="material-symbols-outlined text-[18px]">smartphone</span>
          </button>
        </div>
      </div>

      <div className={`min-h-0 flex-1 overflow-hidden p-3 sm:p-4 ${preview.bg}`}>
        <div className={`mx-auto h-full overflow-y-auto rounded-xl border shadow-lg ${isMobile ? "max-w-[360px]" : "w-full"} ${templateId === "tekno" ? "border-white/10 bg-[#070b12] text-white" : "border-black/5 bg-white text-gray-950"}`}>
          <div className={`sticky top-0 z-10 flex min-h-12 items-center gap-5 border-b px-5 ${templateId === "tekno" ? "border-white/10 bg-[#070b12]" : "border-black/5 bg-white"}`}>
            <span className={`text-sm font-bold tracking-wide ${templateId === "tekno" ? "text-white" : preview.text}`}>{storeName}</span>
            <div className={`items-center gap-3 text-[10px] ${isMobile ? "hidden" : "flex"} ${templateId === "tekno" ? "text-white/70" : "text-gray-600"}`}>
              <span>Home</span>
              <span>Shop</span>
              <span>FAQ</span>
              <span>Lacak</span>
            </div>
            <div className="ml-auto flex items-center gap-2 opacity-80">
              <span className="material-symbols-outlined text-[16px]">search</span>
              <span className="material-symbols-outlined text-[16px]">shopping_bag</span>
              {isMobile ? <span className="material-symbols-outlined text-[18px]">menu</span> : <span className="material-symbols-outlined text-[16px]">person</span>}
            </div>
          </div>

          <TemplatePreviewBody templateId={templateId} isMobile={isMobile} accent={preview.accent} text={preview.text} />

          <footer className={`${templateId === "tekno" ? "bg-[#020617] text-white" : templateId === "nusantara" ? "bg-[#4d2509] text-white" : templateId === "kopi" ? "bg-[#4a2c1a] text-white" : templateId === "alam" ? "bg-[#173d19] text-white" : "bg-[#172d30] text-white"} px-7 py-4`}>
            <div className="flex justify-between gap-4">
              <div>
                <p className="text-xs font-bold">{storeName}</p>
                <p className="mt-1 max-w-sm text-[10px] leading-relaxed opacity-60">Deskripsi singkat toko akan muncul di bagian footer.</p>
              </div>
              <p className="text-[10px] opacity-60">Powered by Midsite</p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}

function TemplatePreviewBody({ templateId, isMobile, accent, text }: { templateId: string; isMobile: boolean; accent: string; text: string }) {
  if (templateId === "nusantara") return <PreviewNusantara isMobile={isMobile} />;
  if (templateId === "kopi") return <PreviewBoutique isMobile={isMobile} />;
  if (templateId === "tekno") return <PreviewTekno isMobile={isMobile} />;
  if (templateId === "alam") return <PreviewAlam isMobile={isMobile} />;
  return <PreviewLentera isMobile={isMobile} accent={accent} text={text} />;
}

function PreviewLentera({ isMobile, accent, text }: { isMobile: boolean; accent: string; text: string }) {
  return (
    <>
      <section className={`grid gap-5 p-7 ${isMobile ? "grid-cols-1" : "grid-cols-2 items-center"}`}>
        <div>
          <p className={`mb-2 text-[10px] uppercase tracking-[0.22em] ${text}`}>Clean storefront</p>
          <h1 className={`max-w-md font-bold ${isMobile ? "text-2xl" : "text-4xl"}`}>Belanja lebih mudah di toko Anda</h1>
          <p className="mt-3 max-w-sm text-sm text-gray-600">Layout bersih, lapang, dan cocok untuk toko umum.</p>
          <span className={`mt-5 inline-flex rounded-full px-5 py-2 text-xs font-semibold text-white ${accent}`}>Belanja Sekarang</span>
        </div>
        <div className={`${isMobile ? "h-44" : "aspect-square"} rounded-[28px] bg-gradient-to-br from-[#00535b]/15 to-[#8e4e14]/10 p-4`}>
          <div className="h-full rounded-[22px] bg-white/70 shadow-sm" />
        </div>
      </section>
      <PreviewProductSection title="Produk Pilihan" tone="light" columns={isMobile ? 2 : 3} />
    </>
  );
}

function PreviewNusantara({ isMobile }: { isMobile: boolean }) {
  return (
    <div className="bg-[#fff8ed]">
      <section className="relative overflow-hidden bg-[#8e4e14] p-7 text-white">
        <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full border border-white/25" />
        <p className="text-[10px] uppercase tracking-[0.25em] text-white/70">Mode katalog</p>
        <h1 className={`${isMobile ? "text-2xl" : "text-4xl"} mt-2 max-w-xl font-bold`}>Katalog pilihan dari toko lokal</h1>
        <p className="mt-3 max-w-lg text-sm text-white/75">Cocok untuk toko dengan banyak produk dan kategori.</p>
      </section>
      <section className={`grid gap-4 p-5 ${isMobile ? "grid-cols-1" : "grid-cols-[150px_1fr]"}`}>
        <div className="flex gap-2 overflow-x-auto lg:block lg:space-y-2">
          {["Semua", "Baju", "Aksesoris"].map((item, index) => (
            <span key={item} className={`shrink-0 rounded-full px-3 py-2 text-xs font-semibold ${index === 0 ? "bg-[#8e4e14] text-white" : "bg-white text-[#6f370d]"}`}>{item}</span>
          ))}
        </div>
        <PreviewProductGrid accent="bg-[#8e4e14]" card="bg-white" columns={isMobile ? 2 : 3} />
      </section>
    </div>
  );
}

function PreviewBoutique({ isMobile }: { isMobile: boolean }) {
  return (
    <div className="bg-[#fbf5ee] text-[#2c170d]">
      <section className={`grid gap-5 p-7 ${isMobile ? "grid-cols-1" : "grid-cols-[0.9fr_1.1fr] items-center"}`}>
        <div>
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#9a623b]">Boutique story</p>
          <h1 className={`${isMobile ? "text-2xl" : "text-4xl"} mt-2 font-bold`}>Koleksi hangat dengan cerita</h1>
          <p className="mt-3 text-sm text-[#6b4a36]">Gaya editorial premium untuk brand personal.</p>
        </div>
        <div className="min-h-48 rounded-[30px] bg-gradient-to-br from-[#4a2c1a] to-[#b77946] p-4">
          <div className="mt-auto rounded-3xl bg-white/90 p-4">
            <p className="text-[10px] uppercase tracking-widest text-[#9a623b]">Curated pick</p>
            <p className="mt-1 text-sm font-bold">Produk unggulan toko</p>
          </div>
        </div>
      </section>
      <section className="p-5">
        <div className={`grid gap-3 ${isMobile ? "grid-cols-1" : "grid-cols-2"}`}>
          {[1, 2].map((item) => (
            <div key={item} className="grid grid-cols-[88px_1fr] overflow-hidden rounded-2xl bg-white">
              <div className="bg-[#ead6c5]" />
              <div className="space-y-2 p-3"><div className="h-2 w-20 rounded bg-[#9a623b]/30" /><div className="h-3 w-full rounded bg-[#4a2c1a]/20" /><div className="h-2 w-16 rounded bg-[#4a2c1a]/40" /></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function PreviewTekno({ isMobile }: { isMobile: boolean }) {
  return (
    <div className="bg-[#070b12] text-white">
      <section className={`grid gap-5 p-7 ${isMobile ? "grid-cols-1" : "grid-cols-2 items-center"}`}>
        <div>
          <p className="text-[10px] uppercase tracking-[0.28em] text-cyan-300">Modern grid</p>
          <h1 className={`${isMobile ? "text-2xl" : "text-4xl"} mt-2 font-black leading-tight`}>Storefront modern untuk brand aktif</h1>
          <p className="mt-3 text-sm text-white/60">Dark mode, tajam, dan compact untuk produk cepat bergerak.</p>
          <span className="mt-5 inline-flex rounded-xl bg-cyan-300 px-5 py-2 text-xs font-black text-[#07111f]">Explore</span>
        </div>
        <div className="min-h-44 rounded-[28px] border border-white/10 bg-[radial-gradient(circle_at_30%_20%,rgba(34,211,238,.25),transparent_35%),linear-gradient(135deg,#111827,#020617)]" />
      </section>
      <PreviewProductSection title="Trending Products" tone="dark" columns={isMobile ? 2 : 4} />
    </div>
  );
}

function PreviewAlam({ isMobile }: { isMobile: boolean }) {
  return (
    <div className="bg-[#f5fbf4] text-[#173d19]">
      <section className="relative overflow-hidden p-7 text-center">
        <div className="absolute -left-14 -top-14 h-44 w-44 rounded-[68%_32%_66%_34%/42%_58%_42%_58%] bg-[#8fbf68]/25" />
        <div className="relative z-10 mx-auto flex max-w-xl flex-col items-center">
          <div className="flex h-28 w-28 items-center justify-center rounded-full border-8 border-white bg-[#e7f3e2] shadow-sm">
            <span className="material-symbols-outlined text-[#2f7d32]">eco</span>
          </div>
          <p className="mt-4 text-[10px] uppercase tracking-[0.28em] text-[#2f7d32]">Organic selection</p>
          <h1 className={`${isMobile ? "text-2xl" : "text-4xl"} mt-2 font-bold`}>Natural, lembut, dan terpercaya</h1>
          <p className="mt-3 text-sm text-[#456447]">Bentuk rounded dan warna lembut untuk brand natural.</p>
        </div>
      </section>
      <PreviewProductSection title="Produk Pilihan" tone="organic" columns={isMobile ? 1 : 4} />
    </div>
  );
}

function PreviewProductSection({ title, tone, columns }: { title: string; tone: "light" | "dark" | "organic"; columns: number }) {
  const dark = tone === "dark";
  const organic = tone === "organic";
  return (
    <section className={`${dark ? "bg-[#0b111c]" : organic ? "bg-[#fffef8]" : "bg-gray-50"} px-7 py-5`}>
      <div className="mb-4">
        <h2 className={`text-lg font-bold ${dark ? "text-white" : organic ? "text-[#173d19]" : "text-gray-950"}`}>{title}</h2>
        <p className={`text-xs ${dark ? "text-white/50" : organic ? "text-[#456447]" : "text-gray-500"}`}>Produk unggulan dari katalog Anda.</p>
      </div>
      <PreviewProductGrid accent={dark ? "bg-cyan-300" : organic ? "bg-[#2f7d32]" : "bg-[#00535b]"} card={dark ? "bg-white/5 border border-white/10" : organic ? "bg-[#f5fbf4]" : "bg-white"} columns={columns} dark={dark} />
    </section>
  );
}

function PreviewProductGrid({ accent, card, columns, dark = false }: { accent: string; card: string; columns: number; dark?: boolean }) {
  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {[1, 2, 3, 4].slice(0, Math.max(columns, 2)).map((item) => (
        <div key={item} className={`space-y-2 rounded-2xl p-2 ${card}`}>
          <div className={`aspect-square rounded-xl ${accent} opacity-20`} />
          <div className={`h-2 w-3/4 rounded-full ${dark ? "bg-white/20" : "bg-gray-200"}`} />
          <div className={`h-2 w-1/2 rounded-full ${accent} opacity-70`} />
        </div>
      ))}
    </div>
  );
}
