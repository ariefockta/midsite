"use client";

import { SaveToast } from "@/components/save-toast";

interface Props {
  initialData: Record<string, unknown>;
  action: (fd: FormData) => Promise<void>;
}

export function LandingEditorForm({ initialData, action }: Props) {
  const d = initialData as Record<string, string | string[] | Array<{ title: string; value: string; description: string }> | number>;

  const benefits = (d.benefits as string[] | undefined) ?? [];
  const bonuses = (d.bonuses as Array<{ title: string; value: string; description: string }> | undefined) ?? [];

  return (
    <form action={action} className="space-y-8 max-w-3xl">
      <SaveToast />

      {/* Section 1: Problem Setup */}
      <fieldset className="space-y-4 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <legend className="text-title-lg font-bold text-on-surface px-2">Section 1: Problem Setup</legend>
        <Field label="Nama Produk" name="product_name" defaultValue={String(d.productName ?? "")} placeholder="E-book Jualan Online" />
        <Field label="Headline" name="headline" defaultValue={String(d.headline ?? "")} placeholder="Bingung Gimana Cara Meningkatkan Penjualan?" />
        <Field label="Sub-headline" name="subheadline" defaultValue={String(d.subheadline ?? "")} placeholder="Tinggal ikuti panduan ini!" />
        <FieldTextarea label="Agitate (buat keadaan jadi parah)" name="agitate" defaultValue={String(d.agitate ?? "")} placeholder="Setiap hari yang berlalu tanpa strategi..." />
        <Field label="Teks Tombol CTA" name="cta_text" defaultValue={String(d.ctaText ?? "AKU MAU SOLUSINYA!")} />
      </fieldset>

      {/* Section 2: Benefits */}
      <fieldset className="space-y-4 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <legend className="text-title-lg font-bold text-on-surface px-2">Section 2: Benefits</legend>
        <Field label="Headline Benefits" name="benefits_headline" defaultValue={String(d.benefitsHeadline ?? "")} placeholder="Yang Akan Kamu Dapatkan" />
        {[0, 1, 2, 3, 4].map((i) => (
          <Field key={i} label={`Benefit ${i + 1}`} name={`benefit_${i + 1}`} defaultValue={benefits[i] ?? ""} placeholder={`Poin benefit ke-${i + 1}`} />
        ))}
      </fieldset>

      {/* Section 3: Product Bridging */}
      <fieldset className="space-y-4 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <legend className="text-title-lg font-bold text-on-surface px-2">Section 3: Product Bridging</legend>
        <Field label="Headline" name="bridge_headline" defaultValue={String(d.bridgeHeadline ?? "")} placeholder="Masalah yang sering dialami..." />
        <FieldTextarea label="Deskripsi (Fitur - Benefit - Meaning)" name="bridge_description" defaultValue={String(d.bridgeDescription ?? "")} placeholder="Sebuah panduan yang..., namun sangat POWERFUL untuk..., sehingga..." />
      </fieldset>

      {/* Section 4: Bonuses */}
      <fieldset className="space-y-4 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <legend className="text-title-lg font-bold text-on-surface px-2">Section 4: Bonus</legend>
        <Field label="Headline Bonus" name="bonus_headline" defaultValue={String(d.bonusHeadline ?? "")} placeholder="BONUS KHUSUS HARI INI!" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-surface-container-low">
            <Field label={`Bonus ${i + 1} Judul`} name={`bonus_${i + 1}_title`} defaultValue={bonuses[i]?.title ?? ""} placeholder="Template Chat Closing" />
            <Field label="Nilai (Rp)" name={`bonus_${i + 1}_value`} defaultValue={bonuses[i]?.value ?? ""} placeholder="Rp 150.000" />
            <Field label="Deskripsi" name={`bonus_${i + 1}_desc`} defaultValue={bonuses[i]?.description ?? ""} placeholder="Script chat yang terbukti..." />
          </div>
        ))}
      </fieldset>

      {/* Section 5: Social Proof */}
      <fieldset className="space-y-4 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <legend className="text-title-lg font-bold text-on-surface px-2">Section 5: Social Proof</legend>
        <Field label="Headline" name="proof_headline" defaultValue={String(d.proofHeadline ?? "")} placeholder="Mereka yang Sudah Merasakan Manfaatnya" />
        <Field label="Deskripsi Testimoni" name="proof_description" defaultValue={String(d.proofDescription ?? "")} placeholder="2 tahun berhasil keluar dari friendzone" />
        <p className="text-label-sm text-on-surface-variant">Screenshot testimoni bisa diupload via menu Produk (gambar produk).</p>
      </fieldset>

      {/* Section 6: Offer Stack */}
      <fieldset className="space-y-4 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <legend className="text-title-lg font-bold text-on-surface px-2">Section 6: Offer Stack</legend>
        <Field label="Headline" name="offer_headline" defaultValue={String(d.offerHeadline ?? "")} placeholder="Yang Akan Kamu DAPATKAN" />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Total Nilai (coret)" name="total_value" defaultValue={String(d.totalValue ?? "")} placeholder="Rp 1.150.000" />
          <Field label="Harga Aktual" name="actual_price" defaultValue={String(d.actualPrice ?? "")} placeholder="Rp 99.000" />
        </div>
        <Field label="Teks Scarcity" name="scarcity_text" defaultValue={String(d.scarcityText ?? "")} placeholder="Diskon hanya berlaku sebelum waktu habis!" />
        <Field label="Countdown (menit)" name="countdown_minutes" defaultValue={String(d.countdownMinutes ?? 60)} type="number" />
      </fieldset>

      {/* Section 7: Handling Objection */}
      <fieldset className="space-y-4 rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-6 shadow-card">
        <legend className="text-title-lg font-bold text-on-surface px-2">Section 7: Handling Objection</legend>
        <FieldTextarea label="Copy Persuasive" name="objection_text" defaultValue={String(d.objectionText ?? "")} placeholder="Bayangkan... Kita selalu percaya bahwa waktu adalah hal yang lebih berharga..." rows={6} />
      </fieldset>

      <button
        type="submit"
        className="w-full rounded-full bg-primary px-5 py-3 text-body-md font-semibold text-on-primary shadow-card hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
      >
        <span className="material-symbols-outlined text-[18px]">save</span>
        Simpan Landing Page
      </button>
    </form>
  );
}

function Field({ label, name, defaultValue = "", placeholder = "", type = "text" }: { label: string; name: string; defaultValue?: string; placeholder?: string; type?: string }) {
  return (
    <div className="space-y-1">
      <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">{label}</label>
      <input name={name} defaultValue={defaultValue} placeholder={placeholder} type={type} className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md focus:outline-none focus:ring-2 focus:ring-primary transition-all" />
    </div>
  );
}

function FieldTextarea({ label, name, defaultValue = "", placeholder = "", rows = 3 }: { label: string; name: string; defaultValue?: string; placeholder?: string; rows?: number }) {
  return (
    <div className="space-y-1">
      <label className="text-label-sm font-label text-on-surface-variant uppercase tracking-wider">{label}</label>
      <textarea name={name} defaultValue={defaultValue} placeholder={placeholder} rows={rows} className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md focus:outline-none focus:ring-2 focus:ring-primary transition-all" />
    </div>
  );
}
