"use client";

import { useState, useTransition, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Label, Textarea } from "@midsite/shared/ui";
import { useLocale } from "@/components/locale-provider";

interface Tenant {
  id: string;
  subdomain: string;
  name: string;
}
interface Category {
  id: string;
  name: string;
  slug: string;
}

interface ActionResult {
  ok: boolean;
  tenantId: string;
  productId?: string;
  error?: string;
  warnings?: string[];
}

interface VariantRow {
  id: string;
  title: string;
  sku: string;
  price_idr: string;
  compare_at_price: string;
  image_url: string;
  weight_gram: string;
  length_cm: string;
  width_cm: string;
  height_cm: string;
}

interface SizeGuideRow {
  size: string;
  [key: string]: string;
}

interface Props {
  tenants: Tenant[];
  categories: Category[];
  action: (formData: FormData) => Promise<ActionResult>;
}

function createEmptyVariant(): VariantRow {
  return {
    id: crypto.randomUUID(),
    title: "",
    sku: "",
    price_idr: "",
    compare_at_price: "",
    image_url: "",
    weight_gram: "1000",
    length_cm: "10",
    width_cm: "10",
    height_cm: "10",
  };
}

const SIZE_PRESETS: Record<string, { columns: string[]; rows: SizeGuideRow[] }> = {
  Baju: {
    columns: ["dada", "panjang", "bahu"],
    rows: [
      { size: "S", dada: "96", panjang: "68", bahu: "40" },
      { size: "M", dada: "100", panjang: "70", bahu: "42" },
      { size: "L", dada: "104", panjang: "72", bahu: "44" },
      { size: "XL", dada: "108", panjang: "74", bahu: "46" },
      { size: "XXL", dada: "112", panjang: "76", bahu: "48" },
    ],
  },
  Celana: {
    columns: ["pinggang", "panjang", "paha"],
    rows: [
      { size: "S", pinggang: "72", panjang: "95", paha: "52" },
      { size: "M", pinggang: "76", panjang: "97", paha: "54" },
      { size: "L", pinggang: "80", panjang: "99", paha: "56" },
      { size: "XL", pinggang: "84", panjang: "101", paha: "58" },
      { size: "XXL", pinggang: "88", panjang: "103", paha: "60" },
    ],
  },
  Sepatu: {
    columns: ["panjang", "lebar"],
    rows: [
      { size: "38", panjang: "24", lebar: "9" },
      { size: "39", panjang: "24.5", lebar: "9.2" },
      { size: "40", panjang: "25", lebar: "9.5" },
      { size: "41", panjang: "25.5", lebar: "9.7" },
      { size: "42", panjang: "26", lebar: "10" },
      { size: "43", panjang: "26.5", lebar: "10.2" },
    ],
  },
};

const PRODUCTS_API = "/api/products";

export default function NewProductForm({ tenants, categories, action }: Props) {
  const router = useRouter();
  const { locale } = useLocale();
  const tx = (id: string, en: string) => locale === "en" ? en : id;
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [categoryName, setCategoryName] = useState("");
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [sizeGuideEnabled, setSizeGuideEnabled] = useState(false);
  const [sizeGuideColumns, setSizeGuideColumns] = useState<string[]>([]);
  const [sizeGuideData, setSizeGuideData] = useState<SizeGuideRow[]>([]);
  const variantFileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const applyPreset = (presetName: string) => {
    const preset = SIZE_PRESETS[presetName];
    if (!preset) return;
    setSizeGuideColumns([...preset.columns]);
    setSizeGuideData(preset.rows.map((r) => ({ ...r })));
  };

  const updateSizeGuideCell = (rowIdx: number, col: string, value: string) => {
    setSizeGuideData((prev) =>
      prev.map((row, i) => (i === rowIdx ? { ...row, [col]: value } : row)),
    );
  };

  const uploadVariantImage = async (variantId: string, file: File) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) return;
    if (file.size > 5 * 1024 * 1024) return;
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      const imageUrl = data.absoluteUrl ?? data.url;
      if (data.ok && imageUrl) {
        setVariants((prev) =>
          prev.map((v) => (v.id === variantId ? { ...v, image_url: imageUrl } : v)),
        );
      }
    } catch { /* ignore */ }
  };

  const handleImageSelect = useCallback((files: FileList | File[]) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const maxSize = 5 * 1024 * 1024;
    const newFiles: File[] = [];
    const newPreviews: string[] = [];

    Array.from(files).forEach((file) => {
      if (!allowedTypes.includes(file.type)) {
        setError("Format gambar harus JPG, PNG, atau WEBP");
        return;
      }
      if (file.size > maxSize) {
        setError("Ukuran gambar maksimum 5 MB");
        return;
      }
      newFiles.push(file);
    });

    if (newFiles.length === 0) return;
    setError(null);

    // Generate previews
    newFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        newPreviews.push(reader.result as string);
        if (newPreviews.length === newFiles.length) {
          setImageFiles((prev) => [...prev, ...newFiles]);
          setImagePreviews((prev) => [...prev, ...newPreviews]);
        }
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const files = e.dataTransfer.files;
      if (files.length > 0) handleImageSelect(files);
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

  const removeImage = (index: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const addVariant = () => {
    setVariants((prev) => [...prev, createEmptyVariant()]);
  };

  const removeVariant = (id: string) => {
    setVariants((prev) => prev.filter((v) => v.id !== id));
  };

  const updateVariant = (id: string, field: keyof VariantRow, value: string) => {
    setVariants((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value } : v)),
    );
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        // Use first tenant automatically
        fd.set("tenant_id", tenants[0]?.id ?? "");
        if (variants.some((variant) => variant.title.trim() && variant.sku.trim())) {
          fd.set("has_custom_variants", "true");
        }
        setError(null);
        setWarnings([]);

        startTransition(async () => {
          // Upload first image and set as image_url for the product action
          let firstImageUrl: string | null = null;
          if (imageFiles.length > 0) {
            try {
              const firstFile = imageFiles[0]!;
              const uploadFd = new FormData();
              uploadFd.set("file", firstFile);
              const uploadRes = await fetch("/api/upload", {
                method: "POST",
                body: uploadFd,
              });
              const uploadData = await uploadRes.json();
              const imageUrl = uploadData.absoluteUrl ?? uploadData.url;
              if (uploadData.ok && imageUrl) {
                firstImageUrl = imageUrl;
              } else {
                setWarnings((prev) => [...prev, uploadData.error ?? "Gambar gagal diunggah"]);
              }
            } catch {
              setWarnings((prev) => [...prev, "Gambar gagal diunggah"]);
            }
          }

          // Add image_url to form data if upload succeeded
          if (firstImageUrl) {
            fd.set("image_url", firstImageUrl);
          }

          const res = await action(fd);
          if (!res.ok) {
            setError(res.error ?? "Gagal menyimpan produk");
            return;
          }
          if (res.warnings) setWarnings((prev) => [...prev, ...res.warnings!]);

          // Upload remaining images via proxy API
          if (res.productId && imageFiles.length > 1) {
            const tenantId = fd.get("tenant_id") as string;
            for (let i = 1; i < imageFiles.length; i++) {
              try {
                const file = imageFiles[i]!;
                const uploadFd = new FormData();
                uploadFd.set("file", file);
                const uploadRes = await fetch("/api/upload", {
                  method: "POST",
                  body: uploadFd,
                });
                const uploadData = await uploadRes.json();
                const imageUrl = uploadData.absoluteUrl ?? uploadData.url;
                if (uploadData.ok && imageUrl) {
                  await fetch(PRODUCTS_API, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "add_image",
                      tenant_id: tenantId,
                      product_id: res.productId,
                      bucket: "local",
                      object_path: imageUrl,
                      public_url: imageUrl,
                      alt_text: "",
                      order_index: i,
                    }),
                  });
                }
              } catch {
                setWarnings((prev) => [...prev, `Gambar ${i + 1} gagal diunggah`]);
              }
            }
          }

          // POST variants via proxy API
          if (res.productId && variants.length > 0) {
            const tenantId = fd.get("tenant_id") as string;
            for (const v of variants) {
              if (!v.title || !v.sku) continue;
              try {
                const variantBody: Record<string, unknown> = {
                  action: "add_variant",
                  tenant_id: tenantId,
                  product_id: res.productId,
                  title: v.title,
                  sku: v.sku,
                  price_idr: Number(v.price_idr) || 1,
                  weight_gram: Math.max(1, Number(v.weight_gram) || 1000),
                  length_cm: Math.max(1, Number(v.length_cm) || 10),
                  width_cm: Math.max(1, Number(v.width_cm) || 10),
                  height_cm: Math.max(1, Number(v.height_cm) || 10),
                };
                if (v.image_url) variantBody.image_url = v.image_url;
                if (v.compare_at_price && Number(v.compare_at_price) > 0) {
                  variantBody.compare_at_price = Number(v.compare_at_price);
                }
                await fetch(PRODUCTS_API, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(variantBody),
                });
              } catch {
                setWarnings((prev) => [...prev, `Varian "${v.title}" gagal disimpan`]);
              }
            }
          }

          // PATCH size guide via proxy API
          if (res.productId && sizeGuideEnabled && sizeGuideData.length > 0) {
            try {
              const sizeGuideJson = sizeGuideColumns.map((col) => ({
                label: col,
                measurements: sizeGuideData.map((row) => ({
                  size: row.size,
                  value: row[col] ?? "",
                })),
              }));
              await fetch(PRODUCTS_API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "patch_product",
                  product_id: res.productId,
                  size_guide_enabled: true,
                  size_guide_json: sizeGuideJson,
                }),
              });
            } catch {
              setWarnings((prev) => [...prev, "Panduan ukuran gagal disimpan"]);
            }
          }

          router.push(`/products?tenant=${encodeURIComponent(res.tenantId)}`);
        });
      }}
      className="space-y-6 max-w-3xl"
    >
      {/* Hidden tenant_id â€” uses first tenant automatically */}
      <input type="hidden" name="tenant_id" value={tenants[0]?.id ?? ""} />

      {/* Title full-width */}
      <div className="space-y-2">
        <Label htmlFor="title">{tx("Judul produk", "Product title")}</Label>
        <Input id="title" name="title" required maxLength={200} placeholder={tx("mis. Kaos Polos Hitam", "e.g. Black T-Shirt")} />
      </div>

      {/* Price row */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="price_idr">{tx("Harga (Rp)", "Price (IDR)")}</Label>
          <PriceInput name="price_idr" required placeholder="79.000" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="compare_at_price">{tx("Harga coret (Rp)", "Compare price")}</Label>
          <PriceInput name="compare_at_price" placeholder={tx("Opsional", "Optional")} />
        </div>
      </div>

      {/* SKU + Stock row */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="sku">SKU</Label>
          <Input id="sku" name="sku" required maxLength={64} className="font-mono" placeholder="KPH-001" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stock">{tx("Stok", "Stock")}</Label>
          <Input id="stock" name="stock" type="number" min={0} placeholder={tx("∞", "∞")} />
        </div>
      </div>

      <details className="rounded-xl border border-outline-variant/30 bg-surface-container-low">
        <summary className="cursor-pointer p-4 flex items-center gap-3">
          <span className="material-symbols-outlined text-primary text-[20px]">local_shipping</span>
          <div className="flex-1">
            <h3 className="text-body-md font-semibold text-on-surface">
              {tx("Berat dan dimensi pengiriman", "Shipping weight and dimensions")}
            </h3>
            <p className="mt-0.5 text-label-sm text-on-surface-variant">
              {tx("Opsional — untuk hitung ongkir otomatis (Pro+)", "Optional — for auto shipping cost (Pro+)")}
            </p>
          </div>
          <span className="material-symbols-outlined text-on-surface-variant">expand_more</span>
        </summary>
        <div className="px-4 pb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="weight_gram">{tx("Berat (gram)", "Weight (gram)")}</Label>
            <Input id="weight_gram" name="weight_gram" type="number" min={1} max={1000000} defaultValue={1000} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="length_cm">{tx("Panjang (cm)", "Length (cm)")}</Label>
            <Input id="length_cm" name="length_cm" type="number" min={1} max={1000} defaultValue={10} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="width_cm">{tx("Lebar (cm)", "Width (cm)")}</Label>
            <Input id="width_cm" name="width_cm" type="number" min={1} max={1000} defaultValue={10} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="height_cm">{tx("Tinggi (cm)", "Height (cm)")}</Label>
            <Input id="height_cm" name="height_cm" type="number" min={1} max={1000} defaultValue={10} />
          </div>
        </div>
      </details>

      <div className="space-y-2">
        <Label htmlFor="category_name">{tx("Kategori", "Category")}</Label>
        <input
          type="hidden"
          name="category_id"
          value={categories.find((category) => category.name === categoryName)?.id ?? ""}
        />
        <select
          id="category_name"
          value={categoryName}
          onChange={(e) => setCategoryName(e.target.value)}
          className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
        >
          <option value="">{tx("Pilih kategori", "Select category")}</option>
          {categories.map((category) => (
            <option key={category.id} value={category.name}>{category.name}</option>
          ))}
        </select>
        {categories.length === 0 && (
          <p className="text-label-sm text-on-surface-variant">
            {tx("Belum ada kategori. Anda bisa menambahkannya dari halaman kategori produk.", "No categories yet. Add one from the product categories page.")}
          </p>
        )}
      </div>

      {/* Description full width */}
      <div className="space-y-2">
        <Label htmlFor="description">{tx("Deskripsi", "Description")}</Label>
        <Textarea id="description" name="description" rows={3} placeholder={tx("Deskripsi produk (opsional)", "Product description (optional)")} />
      </div>

      {/* Multi-Image Upload */}
      <div className="space-y-3">
        <Label className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[20px]">image</span>
          {tx("Gambar produk (opsional, bisa lebih dari satu)", "Product images (optional, multiple allowed)")}
        </Label>

        {/* Preview grid */}
        {imagePreviews.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {imagePreviews.map((preview, idx) => (
              <div key={idx} className="relative">
                <img
                  src={preview}
                  alt={`Preview ${idx + 1}`}
                  className="w-full aspect-square object-cover rounded-xl border border-outline-variant/30"
                />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-error text-on-error flex items-center justify-center text-xs hover:bg-error/80 transition-all"
                  aria-label={`Hapus gambar ${idx + 1}`}
                >
                  <span className="material-symbols-outlined text-[14px]">close</span>
                </button>
                {idx === 0 && (
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary text-on-primary">
                    {tx("Utama", "Primary")}
                  </span>
                )}
              </div>
            ))}
            {/* Add more button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full aspect-square rounded-xl border-2 border-dashed border-outline-variant/50 flex flex-col items-center justify-center gap-1 hover:border-primary/50 hover:bg-surface-container-low transition-all"
            >
              <span className="material-symbols-outlined text-on-surface-variant text-[24px]">add_photo_alternate</span>
              <span className="text-label-sm text-on-surface-variant">{tx("Tambah", "Add")}</span>
            </button>
          </div>
        )}

        {/* Drop zone (shown when no images) */}
        {imagePreviews.length === 0 && (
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
              {tx("Tarik & lepas gambar di sini, atau", "Drag and drop images here, or")}{" "}
              <span className="text-primary font-medium">{tx("klik untuk pilih", "click to browse")}</span>
            </p>
            <p className="text-label-sm text-on-surface-variant mt-1">
              {tx("JPG, PNG, WEBP · Maksimum 5 MB per file · Bisa pilih beberapa sekaligus", "JPG, PNG, WEBP · Maximum 5 MB per file · Multiple selection supported")}
            </p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = e.target.files;
            if (files && files.length > 0) handleImageSelect(files);
            // Reset input so same file can be selected again
            e.target.value = "";
          }}
        />
      </div>

      {/* Variants Section â€” flat, no card styling */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-title-md text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">inventory_2</span>
            {tx("Varian", "Variants")}
          </h3>
          <button
            type="button"
            onClick={addVariant}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-label-md font-medium text-primary border border-primary/30 hover:bg-primary-container/10 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            {tx("Tambah Varian", "Add Variant")}
          </button>
        </div>

        {variants.length === 0 ? (
          <p className="text-body-sm text-on-surface-variant text-center py-4">
            {tx("Belum ada varian. Klik \"Tambah Varian\" untuk menambahkan.", "No variants yet. Click \"Add Variant\" to create one.")}
          </p>
        ) : (
          <div className="space-y-3">
            {variants.map((v) => (
              <div
                key={v.id}
                className="grid grid-cols-[1fr_auto] gap-3 p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low/50"
              >
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <label className="text-label-sm text-on-surface-variant">Nama varian</label>
                    <input
                      type="text"
                      placeholder="mis. Ukuran S"
                      value={v.title}
                      onChange={(e) => updateVariant(v.id, "title", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-label-sm text-on-surface-variant">Berat (gram)</label>
                    <input type="number" min={1} value={v.weight_gram} onChange={(e) => updateVariant(v.id, "weight_gram", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-label-sm text-on-surface-variant">Panjang (cm)</label>
                    <input type="number" min={1} value={v.length_cm} onChange={(e) => updateVariant(v.id, "length_cm", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-label-sm text-on-surface-variant">Lebar (cm)</label>
                    <input type="number" min={1} value={v.width_cm} onChange={(e) => updateVariant(v.id, "width_cm", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-label-sm text-on-surface-variant">Tinggi (cm)</label>
                    <input type="number" min={1} value={v.height_cm} onChange={(e) => updateVariant(v.id, "height_cm", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-label-sm text-on-surface-variant">SKU</label>
                    <input
                      type="text"
                      placeholder="KPH-S"
                      value={v.sku}
                      onChange={(e) => updateVariant(v.id, "sku", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface font-mono placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-label-sm text-on-surface-variant">Harga (Rp)</label>
                    <input
                      type="number"
                      min={1}
                      placeholder="79000"
                      value={v.price_idr}
                      onChange={(e) => updateVariant(v.id, "price_idr", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-label-sm text-on-surface-variant">Harga Coret (Rp)</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="99000"
                      value={v.compare_at_price}
                      onChange={(e) => updateVariant(v.id, "compare_at_price", e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {/* Variant image upload */}
                  <div className="relative">
                    {v.image_url ? (
                      <div className="relative w-9 h-9">
                        <img src={v.image_url} alt="" className="w-9 h-9 rounded-lg object-cover border border-outline-variant/30" />
                        <button
                          type="button"
                          onClick={() => setVariants((prev) => prev.map((vr) => vr.id === v.id ? { ...vr, image_url: "" } : vr))}
                          className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-error text-on-error flex items-center justify-center text-[10px]"
                        >
                          <span className="material-symbols-outlined text-[10px]">close</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => variantFileRefs.current[v.id]?.click()}
                        className="p-2 rounded-lg text-on-surface-variant hover:bg-primary-container/20 transition-colors"
                        title="Upload gambar varian"
                      >
                        <span className="material-symbols-outlined text-[18px]">photo_camera</span>
                      </button>
                    )}
                    <input
                      ref={(el) => { variantFileRefs.current[v.id] = el; }}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadVariantImage(v.id, file);
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeVariant(v.id)}
                    className="p-2 rounded-lg text-error hover:bg-error-container/20 transition-colors"
                    title="Hapus varian"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Size Guide Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-title-md text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">straighten</span>
            {tx("Panduan Ukuran", "Size Guide")}
          </h3>
        </div>

        <label className="flex items-center gap-2 text-body-md text-on-surface cursor-pointer">
          <input
            type="checkbox"
            checked={sizeGuideEnabled}
            onChange={(e) => setSizeGuideEnabled(e.target.checked)}
            className="w-4 h-4 rounded text-primary"
          />
          {tx("Aktifkan Panduan Ukuran", "Enable Size Guide")}
        </label>

        {sizeGuideEnabled && (
          <div className="space-y-4">
            {/* Preset buttons */}
            <div className="flex flex-wrap gap-2">
              {Object.keys(SIZE_PRESETS).map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => applyPreset(name)}
                  className="px-3 py-1.5 rounded-full text-label-md font-medium border border-primary/30 text-primary hover:bg-primary-container/10 transition-colors"
                >
                  {name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  if (sizeGuideColumns.length === 0) setSizeGuideColumns(["ukuran_1"]);
                  setSizeGuideData((prev) => [...prev, { size: `${prev.length + 1}`, ...Object.fromEntries(sizeGuideColumns.map((c) => [c, ""])) }]);
                }}
                className="px-3 py-1.5 rounded-full text-label-md font-medium border border-outline-variant text-on-surface-variant hover:bg-surface-container transition-colors"
              >
                + Baris
              </button>
              <button
                type="button"
                onClick={() => {
                  const colName = prompt("Nama kolom baru (misal: lingkar dada):");
                  if (colName?.trim()) setSizeGuideColumns((prev) => [...prev, colName.trim().toLowerCase()]);
                }}
                className="px-3 py-1.5 rounded-full text-label-md font-medium border border-outline-variant text-on-surface-variant hover:bg-surface-container transition-colors"
              >
                + Kolom
              </button>
            </div>

            {/* Size guide table */}
            {sizeGuideData.length > 0 && sizeGuideColumns.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-outline-variant/30">
                <table className="w-full text-body-sm">
                  <thead>
                    <tr className="bg-surface-container-low">
                      <th className="px-3 py-2 text-left text-label-sm text-on-surface-variant font-medium">Ukuran</th>
                      {sizeGuideColumns.map((col) => (
                        <th key={col} className="px-3 py-2 text-left text-label-sm text-on-surface-variant font-medium capitalize">
                          {col} (cm)
                          <button type="button" onClick={() => setSizeGuideColumns((prev) => prev.filter((c) => c !== col))} className="ml-1 text-error text-[10px]">×</button>
                        </th>
                      ))}
                      <th className="px-2 py-2 w-8"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {sizeGuideData.map((row, rowIdx) => (
                      <tr key={rowIdx} className="border-t border-outline-variant/20">
                        <td className="px-3 py-1">
                          <input
                            type="text"
                            value={row.size}
                            onChange={(e) => setSizeGuideData((prev) => prev.map((r, i) => i === rowIdx ? { ...r, size: e.target.value } : r))}
                            className="w-16 px-2 py-1 rounded border border-outline-variant/30 bg-surface-container-lowest text-body-sm text-on-surface font-medium focus:outline-none focus:border-primary"
                          />
                        </td>
                        {sizeGuideColumns.map((col) => (
                          <td key={col} className="px-3 py-1">
                            <input
                              type="text"
                              value={row[col] ?? ""}
                              onChange={(e) => updateSizeGuideCell(rowIdx, col, e.target.value)}
                              className="w-16 px-2 py-1 rounded border border-outline-variant/30 bg-surface-container-lowest text-body-sm text-on-surface focus:outline-none focus:border-primary transition-colors"
                            />
                          </td>
                        ))}
                        <td className="px-2 py-1">
                          <button type="button" onClick={() => setSizeGuideData((prev) => prev.filter((_, i) => i !== rowIdx))} className="text-error text-label-sm hover:underline">×</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Publish checkbox */}
      <label className="flex items-center gap-2 text-body-md text-on-surface">
        <input type="checkbox" name="publish" defaultChecked className="w-4 h-4 rounded text-primary" />
        {tx("Langsung publikasikan", "Publish immediately")}
      </label>

      {/* Errors & Warnings */}
      {error && (
        <p className="rounded-xl border border-error/30 bg-error-container/10 p-4 text-body-md text-error">{error}</p>
      )}
      {warnings.length > 0 && (
        <ul className="rounded-xl border border-secondary/30 bg-secondary-container/10 p-4 text-body-md text-on-surface-variant space-y-1">
          {warnings.map((w, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="material-symbols-outlined text-secondary text-[16px] mt-0.5">warning</span>
              {w}
            </li>
          ))}
        </ul>
      )}

      {/* Submit button - full width primary */}
      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-primary text-on-primary text-body-md font-semibold py-3.5 rounded-full hover:bg-primary/90 transition-all shadow-card flex items-center justify-center gap-2 disabled:opacity-50"
      >
        <span className="material-symbols-outlined text-[18px]">{isPending ? "progress_activity" : "save"}</span>
        {isPending ? tx("Menyimpan...", "Saving...") : tx("Simpan Produk", "Save Product")}
      </button>
    </form>
  );
}

/** Price input with auto thousand-separator (dots) */
function PriceInput({ name, required, placeholder }: { name: string; required?: boolean; placeholder?: string }) {
  const [display, setDisplay] = useState("");
  const rawValue = display.replace(/\./g, "");

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const digits = e.target.value.replace(/[^\d]/g, "");
    if (!digits) { setDisplay(""); return; }
    setDisplay(Number(digits).toLocaleString("id-ID"));
  }

  return (
    <>
      <input type="hidden" name={name} value={rawValue} />
      <input
        type="text"
        inputMode="numeric"
        value={display}
        onChange={handleChange}
        required={required}
        placeholder={placeholder}
        className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
      />
    </>
  );
}
