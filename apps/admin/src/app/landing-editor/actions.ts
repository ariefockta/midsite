"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function saveLandingPageAction(formData: FormData): Promise<void> {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) return;

  const landingPage = {
    headline: String(formData.get("headline") ?? ""),
    subheadline: String(formData.get("subheadline") ?? ""),
    heroImage: String(formData.get("hero_image") ?? ""),
    agitate: String(formData.get("agitate") ?? ""),
    ctaText: String(formData.get("cta_text") ?? "AKU MAU SOLUSINYA!"),
    benefitsHeadline: String(formData.get("benefits_headline") ?? ""),
    benefits: [
      String(formData.get("benefit_1") ?? ""),
      String(formData.get("benefit_2") ?? ""),
      String(formData.get("benefit_3") ?? ""),
      String(formData.get("benefit_4") ?? ""),
      String(formData.get("benefit_5") ?? ""),
    ].filter(Boolean),
    bridgeHeadline: String(formData.get("bridge_headline") ?? ""),
    bridgeImage: String(formData.get("bridge_image") ?? ""),
    bridgeDescription: String(formData.get("bridge_description") ?? ""),
    bonusHeadline: String(formData.get("bonus_headline") ?? ""),
    bonuses: [
      { title: String(formData.get("bonus_1_title") ?? ""), value: String(formData.get("bonus_1_value") ?? ""), description: String(formData.get("bonus_1_desc") ?? ""), image: "" },
      { title: String(formData.get("bonus_2_title") ?? ""), value: String(formData.get("bonus_2_value") ?? ""), description: String(formData.get("bonus_2_desc") ?? ""), image: "" },
      { title: String(formData.get("bonus_3_title") ?? ""), value: String(formData.get("bonus_3_value") ?? ""), description: String(formData.get("bonus_3_desc") ?? ""), image: "" },
    ].filter((b) => b.title),
    proofHeadline: String(formData.get("proof_headline") ?? ""),
    proofDescription: String(formData.get("proof_description") ?? ""),
    offerHeadline: String(formData.get("offer_headline") ?? ""),
    totalValue: String(formData.get("total_value") ?? ""),
    actualPrice: String(formData.get("actual_price") ?? ""),
    scarcityText: String(formData.get("scarcity_text") ?? ""),
    countdownMinutes: Number(formData.get("countdown_minutes") ?? 60) || 60,
    objectionText: String(formData.get("objection_text") ?? ""),
    productName: String(formData.get("product_name") ?? ""),
  };

  // Merge with existing content_json
  const res = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${ctx.tenant.id}&select=id,content_json&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return;
  const rows = await res.json();
  const existing = rows[0];
  if (!existing) return;

  await fetch(`${POSTGREST_URL}/theme_settings?id=eq.${existing.id}`, {
    method: "PATCH",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      content_json: { ...(existing.content_json ?? {}), landingPage },
    }),
  });

  revalidatePath("/landing-editor");
  redirect("/landing-editor?saved=1");
}
