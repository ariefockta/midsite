// Admin product images via Supabase client (replaces insforge-images.ts).
import "server-only";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diatur",
  );
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export interface AdminProductImage {
  id: string;
  product_id: string;
  bucket: string;
  object_path: string;
  public_url: string;
  alt_text: string;
  order_index: number;
}

export async function adminListProductImages(
  tenantId: string,
  productIds: string[],
): Promise<AdminProductImage[]> {
  if (productIds.length === 0) return [];
  const { data, error } = await supabase
    .from("product_image")
    .select("*")
    .eq("tenant_id", tenantId)
    .in("product_id", productIds)
    .order("order_index", { ascending: true });

  if (error) return [];
  return (data ?? []) as AdminProductImage[];
}
