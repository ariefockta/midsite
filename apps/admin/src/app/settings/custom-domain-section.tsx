"use client";

import { useState } from "react";
import { addCustomDomainAction, removeCustomDomainAction } from "./domain-actions";

interface Domain {
  id: string;
  host: string;
  status: "pending_dns" | "active" | "failed";
  verification_token: string;
}

export function CustomDomainSection({
  domains,
  maxDomains,
  locale,
}: {
  domains: Domain[];
  maxDomains: number;
  locale: "id" | "en";
}) {
  const [showForm, setShowForm] = useState(false);
  const [checking, setChecking] = useState<string | null>(null);
  const en = locale === "en";

  async function verify(domainId: string) {
    setChecking(domainId);
    try {
      await fetch("/api/domains/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain_id: domainId }),
      });
      window.location.reload();
    } finally {
      setChecking(null);
    }
  }

  return (
    <div className="mt-4 space-y-3">
      {domains.map((domain) => (
        <div key={domain.id} className="rounded-xl border border-outline-variant/30 bg-surface-container-low p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-body-md font-semibold text-on-surface">{domain.host}</p>
              <p className="mt-1 text-label-sm text-on-surface-variant">
                {en ? "CNAME to" : "CNAME ke"} <strong>platform.midsite.id</strong>
              </p>
              <p className="mt-1 break-all font-mono text-label-sm text-on-surface-variant">
                {en ? "TXT verification" : "Verifikasi TXT"}: midsite-verification={domain.verification_token}
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-label-sm font-medium ${
              domain.status === "active"
                ? "bg-tertiary-container/20 text-tertiary"
                : domain.status === "failed"
                  ? "bg-error-container/20 text-error"
                  : "bg-secondary-container/20 text-secondary"
            }`}>
              {domain.status === "active" ? (en ? "Active" : "Aktif") : domain.status === "failed" ? (en ? "Failed" : "Gagal") : (en ? "Waiting for DNS" : "Menunggu DNS")}
            </span>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => verify(domain.id)}
              disabled={checking === domain.id}
              className="rounded-full border border-primary px-4 py-2 text-label-md font-semibold text-primary disabled:opacity-50"
            >
              {checking === domain.id ? (en ? "Checking..." : "Memeriksa...") : (en ? "Check DNS" : "Periksa DNS")}
            </button>
            <form action={removeCustomDomainAction}>
              <input type="hidden" name="domain_id" value={domain.id} />
              <button className="rounded-full border border-error px-4 py-2 text-label-md font-semibold text-error">
                {en ? "Remove" : "Hapus"}
              </button>
            </form>
          </div>
        </div>
      ))}

      {domains.length < maxDomains && (
        showForm ? (
          <form action={addCustomDomainAction} className="flex flex-col gap-3 rounded-xl border border-outline-variant/30 p-4 sm:flex-row">
            <input
              name="host"
              required
              placeholder="www.yourstore.com"
              className="min-w-0 flex-1 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-body-md"
            />
            <button className="rounded-full bg-primary px-5 py-2.5 text-body-md font-semibold text-on-primary">
              {en ? "Save Domain" : "Simpan Domain"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-full px-4 py-2.5 text-body-md text-on-surface-variant">
              {en ? "Cancel" : "Batal"}
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="px-5 py-2.5 rounded-full border border-outline-variant text-body-md text-on-surface-variant hover:border-primary hover:text-primary transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            {en ? "Add Custom Domain" : "Tambah Custom Domain"}
          </button>
        )
      )}
      <p className="text-label-sm text-on-surface-variant">
        {en ? `${domains.length} of ${maxDomains} domains used.` : `${domains.length} dari ${maxDomains} domain digunakan.`}
      </p>
    </div>
  );
}
