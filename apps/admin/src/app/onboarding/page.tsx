"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { createTenantAction } from "./actions";
import { PLANS as PLAN_CONFIG, PLAN_ORDER, getPlanFeatureLabels } from "@midsite/shared/plans";
import { STOREFRONT_TEMPLATES, templatesForPlan } from "@midsite/shared/templates";

const PLANS = PLAN_ORDER.map((code) => {
  const plan = PLAN_CONFIG[code];
  return {
    code: plan.id,
    name: plan.name,
    price: plan.priceIdr === 0 ? "Gratis" : `Rp${plan.priceIdr.toLocaleString("id-ID")}/bln`,
    desc: plan.tagline,
    features: getPlanFeatureLabels(plan.id),
    recommended: plan.id === "pro",
  };
});

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [storeName, setStoreName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("starter");
  const [selectedTemplate, setSelectedTemplate] = useState("lentera");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Subdomain validation: lowercase, alphanumeric (and hyphens), 3-20 chars
  const subdomainRegex = /^[a-z0-9][a-z0-9-]{1,18}[a-z0-9]$/;
  const isSubdomainValid = subdomain.length >= 3 && subdomain.length <= 20 && subdomainRegex.test(subdomain);

  function handleStep1Next() {
    if (!ownerName.trim()) {
      setError("Nama owner wajib diisi");
      return;
    }
    if (!storeName.trim()) {
      setError("Nama toko wajib diisi");
      return;
    }
    if (!/^(\+62|62|0)[0-9]{8,13}$/.test(ownerPhone.replace(/[\s-]/g, ""))) {
      setError("Nomor telepon owner belum valid");
      return;
    }
    if (!isSubdomainValid) {
      setError("Subdomain harus 3-20 karakter, huruf kecil & angka saja");
      return;
    }
    setError(null);
    setStep(2);
  }

  function handleStep2Next() {
    setError(null);
    // Submit onboarding
    startTransition(async () => {
      const fd = new FormData();
      fd.set("store_name", storeName.trim());
      fd.set("owner_name", ownerName.trim());
      fd.set("owner_phone", ownerPhone.trim());
      fd.set("subdomain", subdomain);
      fd.set("plan_code", selectedPlan);
      fd.set("template_id", selectedTemplate);

      const result = await createTenantAction(fd);
      if (!result.ok) {
        setError(result.error ?? "Terjadi kesalahan");
        return;
      }

      // If paid plan returns a payment URL, redirect to Midtrans
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl;
        return;
      }

      // Free plan — go to success step
      setStep(3);
    });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-surface to-surface-container-low flex items-center justify-center px-3 py-6 sm:px-margin-mobile sm:py-12">
      <div className="w-full max-w-5xl">
        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-label-sm font-label font-bold transition-all ${
                  step >= s
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-high text-on-surface-variant"
                }`}
              >
                {step > s ? (
                  <span className="material-symbols-outlined text-[16px]">check</span>
                ) : (
                  s
                )}
              </div>
              {s < 3 && (
                <div
                  className={`w-12 h-0.5 ${step > s ? "bg-primary" : "bg-outline-variant"}`}
                />
              )}
            </div>
          ))}
        </div>

        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card p-4 sm:p-8 md:p-10">
          {/* Step 1: Store name + subdomain */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="text-center">
                <span className="material-symbols-outlined text-primary text-[48px]">storefront</span>
                <h1 className="text-headline-md text-on-surface mt-4">Buat Toko Anda</h1>
                <p className="text-body-md text-on-surface-variant mt-2">
                  Langkah pertama menuju toko online premium.
                </p>
              </div>
              <div className="space-y-4">
                <div className="flex flex-col gap-2">
                  <label className="text-body-md font-semibold text-on-surface">Nama Owner</label>
                  <input
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Nama Anda"
                    className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-body-md font-semibold text-on-surface">Nama Toko</label>
                  <input
                    value={storeName}
                    onChange={(e) => {
                      setStoreName(e.target.value);
                      setSubdomain(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]/g, "-")
                          .replace(/-+/g, "-")
                          .replace(/^-|-$/g, "")
                          .slice(0, 20),
                      );
                    }}
                    placeholder="Lentera Home"
                    className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-body-md font-semibold text-on-surface">Nomor Telepon Owner</label>
                  <input
                    type="tel"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-body-md font-semibold text-on-surface">Subdomain</label>
                  <div className="flex items-center gap-0 rounded-xl border border-outline-variant overflow-hidden focus-within:ring-2 focus-within:ring-primary transition-all">
                    <input
                      value={subdomain}
                      onChange={(e) =>
                        setSubdomain(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, "")
                            .slice(0, 20),
                        )
                      }
                      className="flex-1 px-4 py-3 bg-surface-container-lowest text-body-md focus:outline-none"
                      placeholder="lentera-home"
                    />
                    <span className="px-4 py-3 bg-surface-container text-body-md text-on-surface-variant border-l border-outline-variant">
                      .midsite.id
                    </span>
                  </div>
                  {subdomain && (
                    <p
                      className={`text-label-sm font-label flex items-center gap-1 ${
                        isSubdomainValid ? "text-on-surface-variant" : "text-error"
                      }`}
                    >
                      {isSubdomainValid ? (
                        <>
                          <span className="material-symbols-outlined text-tertiary text-[14px]">check_circle</span>
                          {subdomain}.midsite.id tersedia
                        </>
                      ) : (
                        <>
                          <span className="material-symbols-outlined text-error text-[14px]">error</span>
                          Minimal 3 karakter, huruf kecil & angka saja
                        </>
                      )}
                    </p>
                  )}
                </div>
              </div>

              {error && (
                <p className="text-body-md text-error bg-error-container/10 border border-error/20 rounded-xl px-4 py-3">
                  {error}
                </p>
              )}

              <button
                onClick={handleStep1Next}
                disabled={!ownerName || !ownerPhone || !storeName || !subdomain}
                className="w-full bg-primary text-on-primary text-body-md font-semibold py-3.5 rounded-full hover:bg-primary-container transition-all shadow-card disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Lanjut
              </button>
            </div>
          )}

          {/* Step 2: Choose plan */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="text-center">
                <span className="material-symbols-outlined text-primary text-[48px]">workspace_premium</span>
                <h1 className="text-headline-md text-on-surface mt-4">Pilih Paket</h1>
                <p className="text-body-md text-on-surface-variant mt-2">
                  Anda bisa upgrade kapan saja nanti.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {PLANS.map((plan) => (
                  <button
                    key={plan.code}
                    type="button"
                    onClick={() => {
                      setSelectedPlan(plan.code);
                      if (!templatesForPlan(plan.code).some((template) => template.id === selectedTemplate)) setSelectedTemplate("lentera");
                    }}
                    className={`relative text-left p-5 rounded-2xl border transition-all ${
                      selectedPlan === plan.code
                        ? "border-primary bg-primary-container/5 shadow-card ring-2 ring-primary/30"
                        : "border-outline-variant/30 bg-surface-container-lowest hover:border-primary/50"
                    }`}
                  >
                    {plan.recommended && (
                      <span className="absolute -top-2.5 right-4 px-3 py-0.5 rounded-full bg-tertiary text-on-tertiary text-label-sm font-label font-bold">
                        Populer
                      </span>
                    )}
                    <h3 className="text-title-lg text-on-surface font-bold">{plan.name}</h3>
                    <p className="text-headline-sm text-primary font-bold mt-1">{plan.price}</p>
                    <p className="text-body-sm text-on-surface-variant mt-1">{plan.desc}</p>
                    <ul className="mt-3 space-y-1">
                      {plan.features.map((f) => (
                        <li key={f} className="text-body-sm text-on-surface-variant flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-tertiary text-[14px]">check</span>
                          {f}
                        </li>
                      ))}
                    </ul>
                  </button>
                ))}
              </div>

              <div>
                <h2 className="text-title-lg font-bold text-on-surface">Pilih Template Awal</h2>
                <p className="mt-1 text-body-sm text-on-surface-variant">Starter mendapat satu template. Pro dan Business dapat memakai semua template.</p>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {STOREFRONT_TEMPLATES.map((template) => {
                    const allowed = templatesForPlan(selectedPlan).some((item) => item.id === template.id);
                    return (
                      <button
                        key={template.id}
                        type="button"
                        disabled={!allowed}
                        onClick={() => setSelectedTemplate(template.id)}
                        className={`rounded-xl border p-4 text-left transition-all disabled:cursor-not-allowed disabled:opacity-40 ${selectedTemplate === template.id ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-outline-variant/30"}`}
                      >
                        <span className="material-symbols-outlined text-primary">web</span>
                        <p className="mt-2 text-body-md font-semibold">{template.name}</p>
                        <p className="mt-1 text-label-sm text-on-surface-variant">{template.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p className="text-body-md text-error bg-error-container/10 border border-error/20 rounded-xl px-4 py-3">
                  {error}
                </p>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => { setStep(1); setError(null); }}
                  className="flex-1 border border-outline-variant text-on-surface text-body-md font-medium py-3 rounded-full hover:bg-surface-container transition-all"
                >
                  Kembali
                </button>
                <button
                  onClick={handleStep2Next}
                  disabled={isPending}
                  className="flex-1 bg-primary text-on-primary text-body-md font-semibold py-3 rounded-full hover:bg-primary-container transition-all shadow-card disabled:opacity-50"
                >
                  {isPending ? "Membuat toko..." : "Buat Toko"}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Done */}
          {step === 3 && (
            <div className="text-center space-y-6 py-8">
              <div className="w-20 h-20 rounded-full bg-tertiary-container/20 mx-auto flex items-center justify-center">
                <span className="material-symbols-outlined text-tertiary text-[40px] fill">check_circle</span>
              </div>
              <h1 className="text-headline-md text-on-surface">Toko Anda Siap!</h1>
              <p className="text-body-lg text-on-surface-variant max-w-md mx-auto">
                <strong>{storeName}</strong> telah dibuat dengan subdomain{" "}
                <strong>{subdomain}.midsite.id</strong>
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
                <Link
                  href="/"
                  className="bg-primary text-on-primary text-body-md font-semibold px-8 py-3.5 rounded-full hover:bg-primary-container transition-all shadow-card"
                >
                  Buka Dashboard
                </Link>
                <a
                  href={`http://${subdomain}.localhost:3000`}
                  target="_blank"
                  rel="noreferrer"
                  className="border border-outline-variant text-on-surface text-body-md font-medium px-8 py-3.5 rounded-full hover:bg-surface-container transition-all flex items-center justify-center gap-2"
                >
                  Lihat Storefront{" "}
                  <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
