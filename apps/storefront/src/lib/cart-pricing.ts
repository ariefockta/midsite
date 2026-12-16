import "server-only";

import { calculateTotalWeightGram, type ShippingItem } from "@midsite/domain/shipping";
import type { StoredCart } from "@/lib/cart-store";
import { query } from "@/lib/db";

const ADMIN_PUBLIC_ORIGIN = process.env.ADMIN_PUBLIC_ORIGIN ?? "http://localhost:4801";

function normalizePublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/")) return `${ADMIN_PUBLIC_ORIGIN}${url}`;
  return url;
}

interface CanonicalVariant {
  id: string;
  sku: string;
  title: string;
  price_idr: number;
  image_url: string | null;
  weight_gram: number;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  product: {
    title: string;
    slug: string;
    status: "draft" | "published";
    product_image?: Array<{ public_url: string; order_index: number }>;
  } | null;
}

export interface ResolvedCartItem {
  variantId: string;
  sku: string;
  productTitle: string;
  productSlug: string;
  variantTitle: string;
  imageUrl: string | null;
  quantity: number;
  unitPriceIdr: number;
  weightGram: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}

export async function resolveCartItems(
  tenantId: string,
  cart: StoredCart,
): Promise<ResolvedCartItem[]> {
  const variantIds = [...new Set(cart.items.map((item) => item.variantId))];
  if (variantIds.length === 0) return [];

  const result = await query<CanonicalVariant>(
    `SELECT v.id, v.sku, v.title, v.price_idr, v.image_url, v.weight_gram,
            v.length_cm, v.width_cm, v.height_cm,
            jsonb_build_object(
              'title', p.title, 'slug', p.slug, 'status', p.status,
              'product_image', COALESCE(
                (SELECT jsonb_agg(jsonb_build_object('public_url', pi.public_url, 'order_index', pi.order_index) ORDER BY pi.order_index)
                 FROM product_image pi WHERE pi.tenant_id = p.tenant_id AND pi.product_id = p.id),
                '[]'::jsonb
              )
            ) AS product
     FROM variant v
     JOIN product p ON p.id = v.product_id AND p.tenant_id = v.tenant_id
     WHERE v.tenant_id = $1 AND v.id = ANY($2::uuid[]) AND p.status = 'published'`,
    [tenantId, variantIds],
  );
  const variants = result.rows;
  const byId = new Map(variants.map((variant) => [variant.id, variant]));

  return cart.items.flatMap((cartItem) => {
    const variant = byId.get(cartItem.variantId);
    if (!variant || variant.product?.status !== "published") return [];
    const productImage = (variant.product.product_image ?? [])
      .sort((a, b) => a.order_index - b.order_index)[0]?.public_url;
    return [{
      variantId: variant.id,
      sku: variant.sku,
      productTitle: variant.product.title,
      productSlug: variant.product.slug,
      variantTitle: variant.title,
      imageUrl: normalizePublicUrl(variant.image_url) ?? normalizePublicUrl(cartItem.imageUrl) ?? normalizePublicUrl(productImage),
      quantity: cartItem.quantity,
      unitPriceIdr: variant.price_idr,
      weightGram: variant.weight_gram || 1000,
      lengthCm: variant.length_cm || 10,
      widthCm: variant.width_cm || 10,
      heightCm: variant.height_cm || 10,
    }];
  });
}

export function cartSubtotalIdr(items: ResolvedCartItem[]): number {
  return items.reduce(
    (total, item) => total + item.unitPriceIdr * item.quantity,
    0,
  );
}

export function cartTotalWeightGram(items: ResolvedCartItem[]): number {
  return calculateTotalWeightGram(
    items.map((item) => ({
      weightGram: item.weightGram,
      quantity: item.quantity,
    })),
  );
}

export function toShippingItems(items: ResolvedCartItem[]): ShippingItem[] {
  return items.map((item) => ({
    name: item.productTitle,
    description: item.variantTitle || item.sku,
    valueIdr: item.unitPriceIdr,
    weightGram: item.weightGram,
    lengthCm: item.lengthCm,
    widthCm: item.widthCm,
    heightCm: item.heightCm,
    quantity: item.quantity,
  }));
}
