"use client";

import { useState, useTransition } from "react";

const TEMPLATES = [
  { id: "lentera", name: "Lentera Home", desc: "Minimalis modern, cocok untuk home & living" },
  { id: "nusantara", name: "Nusantara", desc: "Tradisional kontemporer, cocok untuk fashion" },
  { id: "kopi", name: "Kopi Nusantara", desc: "Warm & cozy, cocok untuk F&B" },
  { id: "tekno", name: "Tekno", desc: "Clean & sharp, cocok untuk elektronik" },
  { id: "alam", name: "Alam", desc: "Natural & organic, cocok untuk beauty" },
];

const COLOR_PRESETS = [
  { name: "Teal", primary: "#00535b", secondary: "#8e4e14" },
  { name: "Indigo", primary: "#1a237e", secondary: "#ff6f00" },
  { name: "Forest", primary: "#1b5e20", secondary: "#bf360c" },
  { name: "Rose", primary: "#880e4f", secondary: "#4a148c" },
  { name: "Ocean", primary: "#01579b", secondary: "#e65100" },
];

interface Props {
  tenantId: string;
  subdomain: string;
  currentTemplate: string;
  currentPrimaryColor: string;
  currentSecondaryColor: string;
  action: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  canMultiTemplate: boolean;
}

export default function EditorForm({
  tenantId,
  subdomain,
  currentTemplate,
  currentPrimaryColor,
  currentSecondaryColor,
  action,
  canMultiTemplate,
}: Props) {
  const [template, setTemplate] = useState(currentTemplate);
  const [primaryColor, setPrimaryColor] = useState(currentPrimaryColor);
  const [secondaryColor, setSecondaryColor] = useState(currentSecondaryColor);
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function handleSave() {
    const fd = new FormData();
    fd.set("tenant_id", tenantId);
    fd.set("template", template);
    fd.set("primary_color", primaryColor);
    fd.set("secondary_color", secondaryColor);
    setSaved(false);
    startTransition(async () => {
      const res = await action(fd);
      if (res.ok) setSaved(true);
    });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Settings panel */}
      <div className="lg:col-span-1 space-y-6">
        {/* Template */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">palette</span>
            Template
          </h2>
          {!canMultiTemplate && (
            <div className="mb-4 p-3 rounded-xl bg-secondary-container/10 border border-secondary/20 flex items-start gap-2">
              <span className="material-symbols-outlined text-secondary text-[18px] mt-0.5">lock</span>
              <p className="text-body-sm text-on-surface-variant">
                Paket Anda hanya mendukung 1 template. <a href="/billing" className="text-primary font-semibold hover:underline">Upgrade ke Pro</a> untuk akses semua template.
              </p>
            </div>
          )}
          <div className="space-y-2">
            {TEMPLATES.map((t) => {
              const isLocked = !canMultiTemplate && t.id !== "lentera";
              return (
                <label
                  key={t.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                    isLocked
                      ? "border-outline-variant/20 opacity-50 cursor-not-allowed"
                      : template === t.id
                        ? "border-primary bg-primary-container/5 cursor-pointer"
                        : "border-outline-variant/30 hover:border-primary/50 cursor-pointer"
                  }`}
                >
                  <input
                    type="radio"
                    name="template"
                    value={t.id}
                    checked={template === t.id}
                    onChange={() => { if (!isLocked) setTemplate(t.id); }}
                    disabled={isLocked}
                    className="w-4 h-4 text-primary"
                  />
                  <div className="flex-1">
                    <p className="text-body-md font-semibold text-on-surface">{t.name}</p>
                    <p className="text-label-sm font-label text-on-surface-variant">{t.desc}</p>
                  </div>
                  {isLocked && (
                    <span className="material-symbols-outlined text-outline-variant text-[16px]">lock</span>
                  )}
                </label>
              );
            })}
          </div>
        </div>

        {/* Colors */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-card">
          <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">format_color_fill</span>
            Warna
          </h2>
          <div className="flex flex-wrap gap-3 mb-4">
            {COLOR_PRESETS.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => { setPrimaryColor(c.primary); setSecondaryColor(c.secondary); }}
                className={`w-10 h-10 rounded-full border-2 transition-all hover:scale-110 ${
                  primaryColor === c.primary ? "border-primary ring-2 ring-primary/30" : "border-outline-variant"
                }`}
                style={{ backgroundColor: c.primary }}
                title={c.name}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-label-sm font-label text-on-surface-variant">Primary</label>
              <div className="flex items-center gap-2 mt-1">
                <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer" />
                <span className="text-body-md font-mono text-on-surface-variant">{primaryColor}</span>
              </div>
            </div>
            <div>
              <label className="text-label-sm font-label text-on-surface-variant">Secondary</label>
              <div className="flex items-center gap-2 mt-1">
                <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer" />
                <span className="text-body-md font-mono text-on-surface-variant">{secondaryColor}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Save */}
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="w-full bg-primary text-on-primary text-body-md font-semibold py-3.5 rounded-full hover:bg-primary-container transition-all shadow-card flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]">{isPending ? "progress_activity" : "publish"}</span>
          {isPending ? "Menyimpan..." : "Publish Perubahan"}
        </button>
        {saved && (
          <p className="text-body-md text-tertiary text-center flex items-center justify-center gap-1">
            <span className="material-symbols-outlined text-[16px]">check_circle</span>
            Tersimpan! Storefront akan update dalam 60 detik.
          </p>
        )}
      </div>

      {/* Preview */}
      <div className="lg:col-span-2">
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden sticky top-24">
          <div className="h-10 bg-surface-container flex items-center px-4 gap-2 border-b border-outline-variant/30">
            <div className="w-3 h-3 rounded-full bg-error/60" />
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: secondaryColor }} />
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: primaryColor }} />
            <div className="flex-1 mx-4">
              <div className="bg-surface-container-high rounded-md px-3 py-1 text-label-sm font-label text-on-surface-variant text-center">
                {subdomain}.midsite.id
              </div>
            </div>
          </div>
          {/* Live preview */}
          <div className="aspect-[4/3] flex flex-col" style={{ backgroundColor: "#f7f9ff" }}>
            {/* Header preview */}
            <div className="h-14 border-b flex items-center px-6 justify-between" style={{ borderColor: `${primaryColor}20` }}>
              <span className="text-body-lg font-bold" style={{ color: primaryColor }}>
                {TEMPLATES.find((t) => t.id === template)?.name ?? "Store"}
              </span>
              <div className="flex gap-3">
                <div className="w-6 h-6 rounded-full" style={{ backgroundColor: `${primaryColor}15` }} />
                <div className="w-6 h-6 rounded-full" style={{ backgroundColor: `${primaryColor}15` }} />
              </div>
            </div>
            {/* Hero preview */}
            <div className="flex-1 flex items-center p-8">
              <div className="space-y-4 max-w-xs">
                <div className="h-3 rounded-full w-3/4" style={{ backgroundColor: primaryColor }} />
                <div className="h-2 rounded-full w-full" style={{ backgroundColor: `${primaryColor}30` }} />
                <div className="h-2 rounded-full w-2/3" style={{ backgroundColor: `${primaryColor}20` }} />
                <div className="mt-4 h-10 w-32 rounded-full" style={{ backgroundColor: primaryColor }} />
              </div>
            </div>
            {/* Products preview */}
            <div className="p-6 grid grid-cols-3 gap-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl border overflow-hidden" style={{ borderColor: `${primaryColor}15` }}>
                  <div className="aspect-square" style={{ backgroundColor: `${primaryColor}08` }} />
                  <div className="p-2 space-y-1">
                    <div className="h-2 rounded-full w-3/4" style={{ backgroundColor: `${primaryColor}30` }} />
                    <div className="h-2 rounded-full w-1/2" style={{ backgroundColor: secondaryColor }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
