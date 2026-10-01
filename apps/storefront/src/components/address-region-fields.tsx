"use client";

import { useEffect, useId, useState } from "react";

export interface AddressRegion {
  province: string;
  city: string;
  district: string;
  village: string;
  postalCode: string;
}

interface Props {
  initial?: Partial<AddressRegion>;
  onChange?: (region: AddressRegion) => void;
}

type Field = "province" | "city" | "district" | "village";

export function AddressRegionFields({ initial, onChange }: Props) {
  const id = useId();
  const [region, setRegion] = useState<AddressRegion>({
    province: initial?.province ?? "",
    city: initial?.city ?? "",
    district: initial?.district ?? "",
    village: initial?.village ?? "",
    postalCode: initial?.postalCode ?? "",
  });
  const [options, setOptions] = useState<Record<Field, string[]>>({ province: [], city: [], district: [], village: [] });

  useEffect(() => {
    if (!initial) return;
    setRegion({
      province: initial.province ?? "",
      city: initial.city ?? "",
      district: initial.district ?? "",
      village: initial.village ?? "",
      postalCode: initial.postalCode ?? "",
    });
  }, [initial?.province, initial?.city, initial?.district, initial?.village, initial?.postalCode]);

  useEffect(() => onChange?.(region), [region, onChange]);

  async function search(field: Field, value: string) {
    update(field, value);
    if (value.trim().length < 2) return setOptions((current) => ({ ...current, [field]: [] }));
    const type = field === "province" ? "provinsi" : field === "city" ? "kota" : field === "district" ? "kecamatan" : "kelurahan";
    const params = new URLSearchParams({ type, q: value });
    if (region.province) params.set("province", region.province);
    if (region.city) params.set("city", region.city);
    if (region.district) params.set("district", region.district);
    const response = await fetch(`/api/regions?${params}`);
    const data = response.ok ? await response.json() : { items: [] };
    setOptions((current) => ({ ...current, [field]: data.items.map((item: { value: string }) => item.value) }));
  }

  function update(field: Field | "postalCode", value: string) {
    setRegion((current) => {
      const next = { ...current, [field]: value };
      if (field === "province") Object.assign(next, { city: "", district: "", village: "", postalCode: "" });
      if (field === "city") Object.assign(next, { district: "", village: "", postalCode: "" });
      if (field === "district") Object.assign(next, { village: "", postalCode: "" });
      // ponytail: auto-fetch postal code from Biteship when village is selected
      if (field === "village" && value.length >= 3) {
        const searchTerm = `${value} ${current.district} ${current.city}`.trim();
        fetch(`/api/areas?input=${encodeURIComponent(searchTerm)}`)
          .then((r) => r.json())
          .then((data) => {
            if (data.areas?.[0]?.postalCode) {
              setRegion((c) => ({ ...c, postalCode: data.areas[0].postalCode }));
            }
          })
          .catch(() => {});
      }
      return next;
    });
  }

  const fields: Array<{ field: Field; name: string; label: string; placeholder: string; disabled?: boolean }> = [
    { field: "province", name: "province", label: "Provinsi", placeholder: "Ketik minimal 2 huruf" },
    { field: "city", name: "city", label: "Kota / Kabupaten", placeholder: "Ketik dan pilih kota", disabled: !region.province },
    { field: "district", name: "district", label: "Kecamatan", placeholder: "Ketik dan pilih kecamatan", disabled: !region.city },
    { field: "village", name: "village", label: "Kelurahan / Desa", placeholder: "Ketik dan pilih kelurahan", disabled: !region.district },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map(({ field, name, label, placeholder, disabled }) => (
        <label key={field} className="flex min-w-0 flex-col gap-2">
          <span className="text-body-md font-semibold text-on-surface">{label}</span>
          <input
            name={name}
            required
            disabled={disabled}
            list={`${id}-${field}`}
            value={region[field]}
            onChange={(event) => void search(field, event.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-surface-container disabled:opacity-60"
          />
          <datalist id={`${id}-${field}`}>{options[field].map((option) => <option key={option} value={option} />)}</datalist>
        </label>
      ))}
      <label className="flex flex-col gap-2 sm:col-span-2 sm:max-w-xs">
        <span className="text-body-md font-semibold text-on-surface">Kode Pos</span>
        <input
          name="postal_code"
          required
          inputMode="numeric"
          pattern="[0-9]{5}"
          maxLength={5}
          value={region.postalCode}
          onChange={(event) => update("postalCode", event.target.value.replace(/\D/g, "").slice(0, 5))}
          placeholder="5 digit kode pos"
          className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-md outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </label>
    </div>
  );
}
