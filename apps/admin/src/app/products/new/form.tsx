"use client";

import { useState, useTransition, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Label, Textarea } from "@midsite/shared/ui";

interface Tenant {
  id: string;
  subdomain: string;
  name: string;
}

interface ActionResult {
  ok: boolean;
  tenantId: string;
  error?: string;
  warnings?: string[];
}

interface Props {
  tenants: Tenant[];
  action: (formData: FormData) => Promise<ActionResult>;
}

export default function NewProductForm({ tenants, action }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = useCallback((file: File) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Format gambar harus JPG, PNG, atau WEBP");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran gambar maksimum 5 MB");
      return;
    }
    setImageFile(file);
    setError(null);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleImageSelect(file);
    },
    [handleImageSelect],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setError(null);
        setWarnings([]);

        startTransition(async () => {
          // Upload image first if selected
          let imageUrl: string | null = null;
          if (imageFile) {
            try {
              const uploadFd = new FormData();
              uploadFd.set("file", imageFile);
              const uploadRes = await fetch("/api/upload", {
                method: "POST",
                body: uploadFd,
              });
              const uploadData = await uploadRes.json();
              if (uploadData.ok && uploadData.url) {
                imageUrl = uploadData.url;
              } else {
                setWarnings((prev) => [...prev, uploadData.error ?? "Gambar gagal diunggah"]);
              }
            } catch {
              setWarnings((prev) => [...prev, "Gambar gagal diunggah"]);
            }
          }

          // Add image_url to form data if upload succeeded
          if (imageUrl) {
            fd.set("image_url", imageUrl);
          }

          const res = await action(fd);
          if (!res.ok) {
            setError(res.error ?? "Gagal menyimpan produk");
            return;
          }
          if (res.warnings) setWarnings(res.warnings);
          router.push(`/products?tenant=${encodeURIComponent(res.tenantId)}`);
        });
      }}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="tenant_id">Tenant</Label>
        <select
          id="tenant_id"
          name="tenant_id"
          required
          className="flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
        >
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.subdomain})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">Judul produk</Label>
        <Input id="title" name="title" required maxLength={200} placeholder="mis. Kaos Polos Hitam" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Deskripsi</Label>
        <Textarea id="description" name="description" rows={3} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="sku">SKU</Label>
          <Input id="sku" name="sku" required maxLength={64} className="font-mono" placeholder="KPH-DEFAULT" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="price_idr">Harga (Rp)</Label>
          <Input id="price_idr" name="price_idr" type="number" min={1} required placeholder="79000" />
        </div>
      </div>

      {/* Image Upload with Drag & Drop */}
      <div className="space-y-2">
        <Label>Gambar produk (opsional)</Label>
        {imagePreview ? (
          <div className="relative inline-block">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-32 h-32 object-cover rounded-xl border border-outline-variant/30"
            />
            <button
              type="button"
              onClick={removeImage}
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-error text-on-error flex items-center justify-center text-xs hover:bg-error/80 transition-all"
              aria-label="Hapus gambar"
            >
              ✕
            </button>
          </div>
        ) : (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              isDragging
                ? "border-primary bg-primary-container/5"
                : "border-outline-variant/50 hover:border-primary/50 hover:bg-surface-container-low"
            }`}
          >
            <span className="material-symbols-outlined text-on-surface-variant text-[36px] block mb-2">
              cloud_upload
            </span>
            <p className="text-body-md text-on-surface-variant">
              Drag & drop gambar di sini, atau{" "}
              <span className="text-primary font-medium">klik untuk pilih</span>
            </p>
            <p className="text-label-sm text-on-surface-variant mt-1">
              JPG, PNG, WEBP · Maksimum 5 MB
            </p>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleImageSelect(file);
          }}
        />
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="publish" defaultChecked />
        Langsung publikasikan
      </label>

      {error && (
        <p className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">{error}</p>
      )}
      {warnings.length > 0 && (
        <ul className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {warnings.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Menyimpan..." : "Simpan produk"}
      </Button>
    </form>
  );
}
