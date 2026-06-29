"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

export async function deleteProductAction(formData: FormData) {
  const productId = String(formData.get("product_id") ?? "");
  if (!productId) return;

  await fetch(`${POSTGREST_URL}/product?id=eq.${productId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  revalidatePath("/products");
  redirect("/products");
}
