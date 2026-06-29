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

/* ─── Template Preview Components ─── */

function PreviewLentera({ primary, secondary }: { primary: string; secondary: string }) {
  return (
    <div className="aspect-[4/3] flex flex-col" style={{ backgroundColor: "#fafcff" }}>
      {/* Centered minimal header */}
      <div className="h-12 border-b flex items-center justify-center" style={{ borderColor: `${primary}15` }}>
        <span className="text-body-lg font-bold tracking-wide" style={{ color: primary }}>LENTERA</span>
      </div>
      {/* Large hero — single product focus, centered */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center space-y-4 max-w-sm">
          <div className="mx-auto w-40 h-40 rounded-2xl" style={{ backgroundColor: `${primary}08`, border: `1px solid ${primary}15` }} />
          <div className="h-3 rounded-full w-1/2 mx-auto" style={{ backgroundColor: primary }} />
          <div className="h-2 rounded-full w-3/4 mx-auto" style={{ backgroundColor: `${primary}20` }} />
          <div className="h-10 w-28 rounded-full mx-auto" style={{ backgroundColor: primary }} />
        </div>
      </div>
      {/* Clean 3-column grid */}
      <div className="px-8 pb-6 grid grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="text-center space-y-2">
            <div className="aspect-square rounded-xl" style={{ backgroundColor: `${primary}06`, border: `1px solid ${primary}10` }} />
            <div className="h-2 rounded-full w-2/3 mx-auto" style={{ backgroundColor: `${primary}25` }} />
            <div className="h-2 rounded-full w-1/3 mx-auto" style={{ backgroundColor: secondary }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function PreviewNusantara({ primary, secondary }: { primary: string; secondary: string }) {
  return (
    <div className="aspect-[4/3] flex flex-col" style={{ backgroundColor: "#fffdf8" }}>
      {/* Full-width banner header with ornate feel */}
      <div className="h-16 flex items-center px-6 justify-between" style={{ backgroundColor: primary }}>
        <span className="text-body-lg font-bold text-white tracking-wider">NUSANTARA</span>
        <div className="flex gap-2">
          <div className="w-5 h-5 rounded-sm border border-white/40" />
          <div className="w-5 h-5 rounded-sm border border-white/40" />
        </div>
      </div>
      {/* Ornate border accent */}
      <div className="h-2" style={{ backgroundColor: secondary }} />
      {/* Hero — left aligned text, traditional stacked */}
      <div className="flex-1 flex items-center px-8 py-6">
        <div className="w-full flex gap-6">
          <div className="flex-1 space-y-3">
            <div className="h-4 rounded w-3/4" style={{ backgroundColor: primary }} />
            <div className="h-2 rounded w-full" style={{ backgroundColor: `${primary}30` }} />
            <div className="h-2 rounded w-2/3" style={{ backgroundColor: `${primary}20` }} />
            <div className="mt-4 h-10 w-36 rounded-sm" style={{ backgroundColor: secondary }} />
          </div>
          <div className="w-32 h-32 rounded-sm" style={{ backgroundColor: `${primary}10`, border: `2px solid ${secondary}40` }} />
        </div>
      </div>
      {/* Stacked cards */}
      <div className="px-8 pb-6 space-y-3">
        {[1, 2].map((i) => (
          <div key={i} className="flex gap-4 p-3 rounded-sm" style={{ border: `1px solid ${primary}15`, backgroundColor: `${primary}03` }}>
            <div className="w-16 h-16 rounded-sm shrink-0" style={{ backgroundColor: `${secondary}15` }} />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-2 rounded w-3/4" style={{ backgroundColor: `${primary}35` }} />
              <div className="h-2 rounded w-1/2" style={{ backgroundColor: secondary }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PreviewKopi({ primary, secondary }: { primary: string; secondary: string }) {
  // Warm cozy: coffee-brown tones mixed with primary, rounded cards, asymmetric
  const warmBg = "#fdf6f0";
  return (
    <div className="aspect-[4/3] flex flex-col" style={{ backgroundColor: warmBg }}>
      {/* Warm header — split with rounded logo area */}
      <div className="h-14 flex items-center px-6 justify-between" style={{ borderBottom: `2px solid ${secondary}30` }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full" style={{ backgroundColor: secondary }} />
          <span className="text-body-md font-bold" style={{ color: primary }}>Kopi Nusantara</span>
        </div>
        <div className="flex gap-2">
          <div className="w-6 h-6 rounded-full" style={{ backgroundColor: `${primary}15` }} />
          <div className="w-6 h-6 rounded-full" style={{ backgroundColor: `${primary}15` }} />
        </div>
      </div>
      {/* Asymmetric hero */}
      <div className="flex-1 flex items-center px-6 py-4">
        <div className="w-full grid grid-cols-5 gap-4 items-center">
          <div className="col-span-3 space-y-3">
            <div className="h-4 rounded-full w-4/5" style={{ backgroundColor: primary }} />
            <div className="h-2 rounded-full w-full" style={{ backgroundColor: `${secondary}40` }} />
            <div className="h-2 rounded-full w-1/2" style={{ backgroundColor: `${secondary}25` }} />
            <div className="mt-3 h-10 w-28 rounded-full" style={{ backgroundColor: secondary }} />
          </div>
          <div className="col-span-2 aspect-square rounded-3xl" style={{ backgroundColor: `${secondary}18` }} />
        </div>
      </div>
      {/* Rounded cards — asymmetric 2-col */}
      <div className="px-6 pb-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${secondary}20` }}>
          <div className="aspect-[4/3]" style={{ backgroundColor: `${secondary}10` }} />
          <div className="p-3 space-y-1">
            <div className="h-2 rounded-full w-3/4" style={{ backgroundColor: `${primary}30` }} />
            <div className="h-2 rounded-full w-1/2" style={{ backgroundColor: secondary }} />
          </div>
        </div>
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-2xl p-3 flex gap-3" style={{ border: `1px solid ${secondary}20` }}>
              <div className="w-12 h-12 rounded-xl shrink-0" style={{ backgroundColor: `${secondary}12` }} />
              <div className="flex-1 space-y-1 py-1">
                <div className="h-2 rounded-full w-full" style={{ backgroundColor: `${primary}25` }} />
                <div className="h-2 rounded-full w-2/3" style={{ backgroundColor: secondary }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PreviewTekno({ primary, secondary }: { primary: string; secondary: string }) {
  return (
    <div className="aspect-[4/3] flex flex-col" style={{ backgroundColor: "#0d1117" }}>
      {/* Dark tech header with accent line */}
      <div className="h-12 flex items-center px-6 justify-between border-b" style={{ borderColor: `${primary}40` }}>
        <span className="text-body-md font-bold tracking-widest text-white uppercase">TEKNO</span>
        <div className="flex gap-3">
          <div className="w-5 h-5 rounded" style={{ backgroundColor: `${primary}30` }} />
          <div className="w-5 h-5 rounded" style={{ backgroundColor: `${primary}30` }} />
        </div>
      </div>
      {/* Hero — tech grid style */}
      <div className="flex-1 flex items-center px-8 py-6">
        <div className="w-full grid grid-cols-2 gap-6 items-center">
          <div className="space-y-3">
            <div className="h-4 rounded w-4/5" style={{ backgroundColor: primary }} />
            <div className="h-2 rounded w-full" style={{ backgroundColor: `${primary}40` }} />
            <div className="h-2 rounded w-2/3" style={{ backgroundColor: `${primary}25` }} />
            <div className="mt-4 h-10 w-32 rounded" style={{ backgroundColor: primary }} />
          </div>
          <div className="aspect-square rounded-lg" style={{ backgroundColor: `${primary}15`, border: `1px solid ${primary}30` }} />
        </div>
      </div>
      {/* 4-column product grid — compact tech cards */}
      <div className="px-6 pb-5 grid grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-lg p-2 space-y-2" style={{ backgroundColor: `${primary}08`, border: `1px solid ${primary}20` }}>
            <div className="aspect-square rounded" style={{ backgroundColor: `${primary}12` }} />
            <div className="h-2 rounded w-3/4" style={{ backgroundColor: `${primary}30` }} />
            <div className="h-2 rounded w-1/2" style={{ backgroundColor: secondary }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function PreviewAlam({ primary, secondary }: { primary: string; secondary: string }) {
  return (
    <div className="aspect-[4/3] flex flex-col" style={{ backgroundColor: "#fefcf7" }}>
      {/* Soft natural header */}
      <div className="h-14 flex items-center px-6 justify-between" style={{ borderBottom: `1px solid ${primary}20` }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full" style={{ backgroundColor: `${primary}20` }} />
          <span className="text-body-md font-semibold" style={{ color: primary }}>Alam</span>
        </div>
        <div className="flex gap-2">
          <div className="w-5 h-5 rounded-full" style={{ backgroundColor: `${secondary}20` }} />
        </div>
      </div>
      {/* Organic flowing hero */}
      <div className="flex-1 flex items-center justify-center px-8 py-6">
        <div className="text-center space-y-4 max-w-sm">
          <div className="mx-auto w-28 h-28 rounded-full" style={{ backgroundColor: `${primary}10`, border: `2px dashed ${primary}30` }} />
          <div className="h-4 rounded-full w-2/3 mx-auto" style={{ backgroundColor: primary }} />
          <div className="h-2 rounded-full w-4/5 mx-auto" style={{ backgroundColor: `${primary}25` }} />
          <div className="h-10 w-36 rounded-full mx-auto" style={{ backgroundColor: secondary }} />
        </div>
      </div>
      {/* 2-column natural product cards */}
      <div className="px-8 pb-6 grid grid-cols-2 gap-4">
        {[1, 2].map((i) => (
          <div key={i} className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${primary}15` }}>
            <div className="aspect-[3/2]" style={{ backgroundColor: `${primary}06` }} />
            <div className="p-3 space-y-2">
              <div className="h-2 rounded-full w-3/4" style={{ backgroundColor: `${primary}30` }} />
              <div className="h-2 rounded-full w-1/2" style={{ backgroundColor: secondary }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


function TemplatePreview({ template, primary, secondary }: { template: string; primary: string; secondary: string }) {
  switch (template) {
    case "lentera":
      return <PreviewLentera primary={primary} secondary={secondary} />;
    case "nusantara":
      return <PreviewNusantara primary={primary} secondary={secondary} />;
    case "kopi":
      return <PreviewKopi primary={primary} secondary={secondary} />;
    case "tekno":
      return <PreviewTekno primary={primary} secondary={secondary} />;
    case "alam":
      return <PreviewAlam primary={primary} secondary={secondary} />;
    default:
      return <PreviewLentera primary={primary} secondary={secondary} />;
  }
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
          {/* Live preview — different per template */}
          <TemplatePreview template={template} primary={primaryColor} secondary={secondaryColor} />
        </div>
      </div>
    </div>
  );
}
