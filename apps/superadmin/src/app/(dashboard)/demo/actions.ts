"use server";

import { revalidatePath } from "next/cache";
import { slugify } from "@midsite/domain";
import { serviceHeaders } from "@/lib/postgrest";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const DEMO_TENANT_ID = "d2a80464-2959-4bc6-b85e-dde09bbfd791";

function headers(prefer?: string): HeadersInit {
  return serviceHeaders(prefer);
}

export async function addDemoProductAction(
  formData: FormData,
): Promise<void> {
  const title = String(formData.get("title") ?? "").trim();
  const sku = String(formData.get("sku") ?? "").trim();
  const priceRaw = String(formData.get("price_idr") ?? "");
  const publish = formData.get("publish") != null;
  const imageUrl = String(formData.get("image_url") ?? "").trim();

  if (!title || !sku) {
    return;
  }

  const price_idr = Number(priceRaw);
  if (!Number.isFinite(price_idr) || price_idr <= 0) {
    return;
  }

  const slug = slugify(title) || `produk-${Date.now()}`;

  // Create product
  const productRes = await fetch(`${POSTGREST_URL}/product`, {
    method: "POST",
    headers: headers("return=representation"),
    body: JSON.stringify({
      tenant_id: DEMO_TENANT_ID,
      slug,
      title,
      description: "",
      status: publish ? "published" : "draft",
      published_at: publish ? new Date().toISOString() : null,
    }),
  });

  if (!productRes.ok) {
    const text = await productRes.text();
    console.error(`Gagal membuat produk: ${text}`);
    return;
  }

  const [product] = await productRes.json();
  if (!product) return;

  // Create default variant
  const variantRes = await fetch(`${POSTGREST_URL}/variant`, {
    method: "POST",
    headers: headers("return=minimal"),
    body: JSON.stringify({
      tenant_id: DEMO_TENANT_ID,
      product_id: product.id,
      sku,
      title: "Default",
      price_idr,
    }),
  });

  if (!variantRes.ok) {
    const text = await variantRes.text();
    console.error(`Produk dibuat tapi variant gagal: ${text}`);
    return;
  }

  // Add product image if URL provided
  if (imageUrl) {
    await fetch(`${POSTGREST_URL}/product_image`, {
      method: "POST",
      headers: headers("return=minimal"),
      body: JSON.stringify({
        tenant_id: DEMO_TENANT_ID,
        product_id: product.id,
        bucket: "external",
        object_path: imageUrl,
        public_url: imageUrl,
        alt_text: title,
        order_index: 0,
      }),
    });
  }

  revalidatePath("/demo");
}

export async function deleteDemoProductAction(
  formData: FormData,
): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  // Delete variants first
  await fetch(
    `${POSTGREST_URL}/variant?product_id=eq.${encodeURIComponent(id)}`,
    { method: "DELETE", headers: headers() },
  );

  // Delete product images
  await fetch(
    `${POSTGREST_URL}/product_image?product_id=eq.${encodeURIComponent(id)}`,
    { method: "DELETE", headers: headers() },
  );

  // Delete product
  const res = await fetch(
    `${POSTGREST_URL}/product?id=eq.${encodeURIComponent(id)}`,
    { method: "DELETE", headers: headers() },
  );

  if (!res.ok) {
    const text = await res.text();
    console.error(`Gagal menghapus: ${text}`);
    return;
  }

  revalidatePath("/demo");
}

export async function saveDemoThemeAction(
  formData: FormData,
): Promise<void> {
  const templateId = String(formData.get("template") ?? "lentera");
  const primaryColor = String(formData.get("primary_color") ?? "#00535b");
  const secondaryColor = String(formData.get("secondary_color") ?? "#8e4e14");

  // Check if theme_settings exists
  const existingRes = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${DEMO_TENANT_ID}&select=id&limit=1`,
    { headers: headers(), cache: "no-store" },
  );
  const rows = existingRes.ok ? await existingRes.json() : [];

  if (rows.length > 0) {
    const res = await fetch(
      `${POSTGREST_URL}/theme_settings?tenant_id=eq.${DEMO_TENANT_ID}`,
      {
        method: "PATCH",
        headers: headers(),
        body: JSON.stringify({
          template_id: templateId,
          primary_color: primaryColor,
          secondary_color: secondaryColor,
          published_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      },
    );
    if (!res.ok) {
      console.error(`Gagal menyimpan tema: ${await res.text()}`);
      return;
    }
  } else {
    const res = await fetch(`${POSTGREST_URL}/theme_settings`, {
      method: "POST",
      headers: headers("return=minimal"),
      body: JSON.stringify({
        tenant_id: DEMO_TENANT_ID,
        template_id: templateId,
        primary_color: primaryColor,
        secondary_color: secondaryColor,
        published_at: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      console.error(`Gagal menyimpan tema: ${await res.text()}`);
      return;
    }
  }

  revalidatePath("/demo");
}

export async function saveDemoContentAction(
  formData: FormData,
): Promise<void> {
  const heroHeadline = String(formData.get("hero_headline") ?? "");
  const heroSubtitle = String(formData.get("hero_subtitle") ?? "");
  const heroButtonText = String(formData.get("hero_button_text") ?? "");

  // Fetch current content_json
  const existingRes = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${DEMO_TENANT_ID}&select=id,content_json`,
    { headers: headers(), cache: "no-store" },
  );
  const rows = existingRes.ok ? await existingRes.json() : [];

  const currentContent = rows[0]?.content_json ?? {};
  const updatedContent = {
    ...currentContent,
    hero: {
      ...(currentContent.hero ?? {}),
      headline: heroHeadline,
      subtitle: heroSubtitle,
      buttonText: heroButtonText,
      buttonLink: currentContent.hero?.buttonLink ?? "/shop",
    },
  };

  if (rows.length > 0) {
    const res = await fetch(
      `${POSTGREST_URL}/theme_settings?tenant_id=eq.${DEMO_TENANT_ID}`,
      {
        method: "PATCH",
        headers: headers(),
        body: JSON.stringify({
          content_json: updatedContent,
          updated_at: new Date().toISOString(),
        }),
      },
    );
    if (!res.ok) {
      console.error(`Gagal menyimpan konten: ${await res.text()}`);
      return;
    }
  } else {
    const res = await fetch(`${POSTGREST_URL}/theme_settings`, {
      method: "POST",
      headers: headers("return=minimal"),
      body: JSON.stringify({
        tenant_id: DEMO_TENANT_ID,
        template_id: "lentera",
        primary_color: "#00535b",
        secondary_color: "#8e4e14",
        content_json: updatedContent,
        published_at: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      console.error(`Gagal menyimpan konten: ${await res.text()}`);
      return;
    }
  }

  revalidatePath("/demo");
}
