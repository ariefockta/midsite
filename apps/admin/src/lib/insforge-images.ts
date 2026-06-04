// Helper terpisah untuk fetch product images. Dipanggil dari halaman list
// produk admin. Mengembalikan array kosong bila tabel/RLS belum siap.

import "server-only";
import type { AdminProductImage } from "./insforge";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

export async function adminListProductImages(
  tenantId: string,
  productIds: string[],
): Promise<AdminProductImage[]> {
  if (productIds.length === 0) return [];
  const ids = productIds.map((id) => `"${id}"`).join(",");
  const url =
    `${POSTGREST_URL}/product_image?tenant_id=eq.${encodeURIComponent(tenantId)}` +
    `&product_id=in.(${ids})&select=*&order=order_index.asc`;
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
    },
    cache: "no-store",
  });
  if (!res.ok) return [];
  return (await res.json()) as AdminProductImage[];
}
