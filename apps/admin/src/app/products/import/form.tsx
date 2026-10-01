"use client";

import { useState, useTransition } from "react";
import type { PreviewResult, CreateResult } from "./actions";
import type { ParsedProduct } from "@/lib/ai/provider";

interface Props {
  tenantId: string;
  en: boolean;
  previewAction: (formData: FormData) => Promise<PreviewResult>;
  confirmAction: (formData: FormData) => Promise<CreateResult>;
}

function formatIdr(n: number): string {
  return new Intl.NumberFormat("id-ID").format(n);
}

export default function ImportForm({ tenantId, en, previewAction, confirmAction }: Props) {
  const [rawText, setRawText] = useState("");
  const [preview, setPreview] = useState<ParsedProduct[] | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreateResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function runPreview() {
    setError(null);
    setResult(null);
    const fd = new FormData();
    fd.set("tenant_id", tenantId);
    fd.set("raw_text", rawText);
    startTransition(async () => {
      const res = await previewAction(fd);
      if (!res.ok) {
        setError(res.error ?? (en ? "Preview failed" : "Pratinjau gagal"));
        setPreview(null);
        return;
      }
      setPreview(res.products ?? []);
      setProvider(res.provider ?? null);
    });
  }

  function runConfirm() {
    if (!preview) return;
    setError(null);
    const fd = new FormData();
    fd.set("tenant_id", tenantId);
    fd.set("products", JSON.stringify(preview));
    startTransition(async () => {
      const res = await confirmAction(fd);
      setResult(res);
      if (!res.ok) {
        setError(res.error ?? (en ? "Create failed" : "Pembuatan gagal"));
        return;
      }
      // Success: clear the editing state so the user sees the summary.
      setPreview(null);
      setRawText("");
    });
  }

  function resetAll() {
    setPreview(null);
    setResult(null);
    setError(null);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Step 1: paste text (hidden once a preview is showing) */}
      {!preview && (
        <div className="flex flex-col gap-3">
          <label htmlFor="raw_text" className="text-label-md font-label text-on-surface">
            {en ? "Product text" : "Teks produk"}
          </label>
          <p className="text-body-sm text-on-surface-variant -mt-1">
            {en
              ? "One product per paragraph (separate products with a blank line). Lines like \"Category: …\" / \"Price: Rp 50.000\" are recognised."
              : "Satu produk per paragraf (pisahkan antar produk dengan baris kosong). Baris seperti \"Kategori: …\" / \"Harga: Rp 50.000\" akan dikenali."}
          </p>
          <textarea
            id="raw_text"
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={12}
            placeholder={
              en
                ? "Running Shoes\nLightweight and comfortable\nCategory: Footwear\nPrice: Rp 250.000\n\nLeather Bag\nHandmade genuine leather\nHarga: 350rb"
                : "Sepatu Lari\nRingan dan nyaman\nKategori: Alas Kaki\nHarga: Rp 250.000\n\nTas Kulit\nKulit asli buatan tangan\nHarga: 350rb"
            }
            className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md font-mono focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
          />
          <div>
            <button
              type="button"
              onClick={runPreview}
              disabled={isPending || !rawText.trim()}
              className="bg-primary text-on-primary text-body-md font-semibold py-2.5 px-6 rounded-full hover:bg-primary-container transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending ? (en ? "Formatting…" : "Memformat…") : en ? "Preview" : "Pratinjau"}
            </button>
          </div>
        </div>
      )}

      {/* Step 2: review the formatted products before writing */}
      {preview && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-title-md text-on-surface">
              {en ? "Review" : "Tinjau"} ({preview.length})
            </h2>
            {provider && (
              <span className="text-label-sm font-label text-on-surface-variant">
                {en ? "formatter" : "pemformat"}: {provider}
              </span>
            )}
          </div>
          <p className="text-body-sm text-on-surface-variant -mt-2">
            {en
              ? "These will be created as DRAFT products. You can edit and publish each one afterwards."
              : "Ini akan dibuat sebagai produk DRAF. Anda bisa menyunting dan menerbitkan tiap produk setelahnya."}
          </p>

          <ul className="flex flex-col gap-3">
            {preview.map((p, i) => (
              <li
                key={i}
                className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-body-lg font-semibold text-on-surface">{p.title}</p>
                    {p.description && (
                      <p className="mt-1 text-body-sm text-on-surface-variant whitespace-pre-line">
                        {p.description}
                      </p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    {typeof p.priceIdr === "number" && (
                      <p className="text-body-md font-semibold text-on-surface">
                        Rp {formatIdr(p.priceIdr)}
                      </p>
                    )}
                    {p.category && (
                      <p className="mt-1 text-label-sm font-label text-on-surface-variant">
                        {p.category}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={runConfirm}
              disabled={isPending || preview.length === 0}
              className="bg-primary text-on-primary text-body-md font-semibold py-2.5 px-6 rounded-full hover:bg-primary-container transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending
                ? en
                  ? "Creating…"
                  : "Membuat…"
                : en
                  ? `Create ${preview.length} draft(s)`
                  : `Buat ${preview.length} draf`}
            </button>
            <button
              type="button"
              onClick={() => setPreview(null)}
              disabled={isPending}
              className="border border-outline-variant text-on-surface text-body-md font-semibold py-2.5 px-6 rounded-full hover:border-primary hover:text-primary transition-all disabled:opacity-50"
            >
              {en ? "Edit text" : "Ubah teks"}
            </button>
          </div>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <p className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">{error}</p>
      )}

      {/* Success summary */}
      {result && result.ok && (
        <div className="rounded-xl border border-tertiary/40 bg-tertiary-container/10 p-4">
          <p className="text-body-md font-semibold text-on-surface">
            {en
              ? `Created ${result.created} draft product(s), skipped ${result.skipped}.`
              : `Berhasil membuat ${result.created} produk draf, melewati ${result.skipped}.`}
          </p>
          {result.skippedReasons && result.skippedReasons.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-body-sm text-on-surface-variant">
              {result.skippedReasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={resetAll}
            className="mt-3 text-primary font-semibold text-body-md hover:underline"
          >
            {en ? "Import more" : "Impor lagi"}
          </button>
        </div>
      )}
    </div>
  );
}
