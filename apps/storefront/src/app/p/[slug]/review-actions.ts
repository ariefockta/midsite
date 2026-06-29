"use server";

import { revalidatePath } from "next/cache";
import { getCustomerSession } from "@/lib/customer-session";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function headers(): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
  };
}

export async function submitProductReviewAction(formData: FormData): Promise<void> {
  const session = await getCustomerSession();
  if (!session) return;

  const productId = String(formData.get("product_id") ?? "");
  const productSlug = String(formData.get("product_slug") ?? "");
  const rating = Number(formData.get("rating") ?? 0);
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 2000);
  if (!productId || !productSlug || rating < 1 || rating > 5 || !comment) return;

  const variantRes = await fetch(
    `${POSTGREST_URL}/variant?tenant_id=eq.${session.tenantId}&product_id=eq.${productId}&select=id`,
    { headers: headers(), cache: "no-store" },
  );
  if (!variantRes.ok) return;
  const variantIds = ((await variantRes.json()) as Array<{ id: string }>).map((variant) => variant.id);
  if (variantIds.length === 0) return;

  const orderRes = await fetch(
    `${POSTGREST_URL}/order?tenant_id=eq.${session.tenantId}&customer_email=eq.${encodeURIComponent(session.email)}&status=eq.delivered&select=id`,
    { headers: headers(), cache: "no-store" },
  );
  if (!orderRes.ok) return;
  const orderIds = ((await orderRes.json()) as Array<{ id: string }>).map((order) => order.id);
  if (orderIds.length === 0) return;

  const itemRes = await fetch(
    `${POSTGREST_URL}/order_item?order_id=in.(${orderIds.join(",")})&variant_id=in.(${variantIds.join(",")})&select=order_id&limit=1`,
    { headers: headers(), cache: "no-store" },
  );
  if (!itemRes.ok) return;
  const items = (await itemRes.json()) as Array<{ order_id: string }>;
  const orderId = items[0]?.order_id;
  if (!orderId) return;

  await fetch(`${POSTGREST_URL}/product_review?on_conflict=product_id,customer_id`, {
    method: "POST",
    headers: { ...headers(), Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      tenant_id: session.tenantId,
      product_id: productId,
      customer_id: session.id,
      order_id: orderId,
      rating,
      title,
      comment,
      status: "published",
      updated_at: new Date().toISOString(),
    }),
  });
  revalidatePath(`/p/${productSlug}`);
  revalidatePath("/shop");
}
