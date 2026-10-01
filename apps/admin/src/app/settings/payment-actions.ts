"use server";

import { revalidatePath } from "next/cache";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

async function getThemeSettingsForCurrentTenant() {
  const context = await getCurrentTenantContext();
  if (!context.tenant || !hasMinRole(context.role, "admin")) return null;

  const response = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(context.tenant.id)}&select=id,content_json&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!response.ok) return null;
  const existing = (await response.json())[0];
  return { context, existing };
}

async function upsertManualPayment(contentJson: Record<string, unknown>, tenantId: string, existingId?: string) {
  if (existingId) {
    await fetch(`${POSTGREST_URL}/theme_settings?id=eq.${encodeURIComponent(existingId)}`, {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ content_json: contentJson }),
    });
  } else {
    await fetch(`${POSTGREST_URL}/theme_settings`, {
      method: "POST",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        tenant_id: tenantId,
        template_id: "lentera",
        primary_color: "#00535b",
        content_json: contentJson,
      }),
    });
  }

  revalidatePath("/settings");
  revalidatePath("/payments");
}

export async function updateManualPaymentAction(formData: FormData): Promise<void> {
  const state = await getThemeSettingsForCurrentTenant();
  if (!state) return;
  const tenantId = state.context.tenant?.id;
  if (!tenantId) return;

  const previousContent = state.existing?.content_json ?? {};
  const manualPayment = {
    ...((previousContent.manualPayment as Record<string, unknown> | undefined) ?? {}),
    enabled: true,
    instructions: String(formData.get("instructions") ?? "").trim().slice(0, 800),
    codEnabled: formData.get("cod_enabled") === "on",
  };

  if (!manualPayment.instructions) {
    manualPayment.instructions = "Silakan transfer sesuai nominal order. Pesanan diproses setelah admin toko memverifikasi pembayaran.";
  }

  await upsertManualPayment(
    {
      ...previousContent,
      manualPayment,
    },
    tenantId,
    state.existing?.id,
  );
}

export async function addManualPaymentMethodAction(formData: FormData): Promise<void> {
  const state = await getThemeSettingsForCurrentTenant();
  if (!state) return;
  const tenantId = state.context.tenant?.id;
  if (!tenantId) return;

  const previousContent = state.existing?.content_json ?? {};
  const manualPayment = ((previousContent.manualPayment as Record<string, unknown> | undefined) ?? {});
  const existingMethods = Array.isArray(manualPayment.paymentMethods) ? manualPayment.paymentMethods : [];
  const type = String(formData.get("method_type") ?? "bank") === "qris" ? "qris" : "bank";
  const label = String(formData.get("label") ?? "").trim().slice(0, 80) || (type === "qris" ? "QRIS" : "Transfer Bank");
  const bankName = String(formData.get("bank_name") ?? "").trim().slice(0, 80);
  const accountNumber = String(formData.get("account_number") ?? "").trim().replace(/[^\d -]/g, "").slice(0, 40);
  const accountHolder = String(formData.get("account_holder") ?? "").trim().slice(0, 120);
  const qrisLabel = String(formData.get("qris_label") ?? "").trim().slice(0, 160);

  if (type === "bank" && (!bankName || !accountNumber || !accountHolder)) return;
  if (type === "qris" && !qrisLabel) return;

  const paymentMethods = [
    ...existingMethods,
    {
      id: crypto.randomUUID(),
      type,
      label,
      bankName,
      accountNumber,
      accountHolder,
      qrisLabel,
      enabled: true,
    },
  ];

  await upsertManualPayment(
    {
      ...previousContent,
      manualPayment: {
        ...manualPayment,
        enabled: true,
        paymentMethods,
      },
    },
    tenantId,
    state.existing?.id,
  );
}

export async function updateManualPaymentMethodAction(formData: FormData): Promise<void> {
  const state = await getThemeSettingsForCurrentTenant();
  if (!state) return;
  const tenantId = state.context.tenant?.id;
  if (!tenantId) return;

  const previousContent = state.existing?.content_json ?? {};
  const manualPayment = ((previousContent.manualPayment as Record<string, unknown> | undefined) ?? {});
  const existingMethods = Array.isArray(manualPayment.paymentMethods) ? manualPayment.paymentMethods : [];
  const methodId = String(formData.get("method_id") ?? "");
  const type = String(formData.get("method_type") ?? "bank") === "qris" ? "qris" : "bank";
  const label = String(formData.get("label") ?? "").trim().slice(0, 80) || (type === "qris" ? "QRIS" : "Transfer Bank");
  const bankName = String(formData.get("bank_name") ?? "").trim().slice(0, 80);
  const accountNumber = String(formData.get("account_number") ?? "").trim().replace(/[^\d -]/g, "").slice(0, 40);
  const accountHolder = String(formData.get("account_holder") ?? "").trim().slice(0, 120);
  const qrisLabel = String(formData.get("qris_label") ?? "").trim().slice(0, 160);

  if (!methodId) return;
  if (type === "bank" && (!bankName || !accountNumber || !accountHolder)) return;
  if (type === "qris" && !qrisLabel) return;

  const paymentMethods = existingMethods.map((method) => {
    if (typeof method !== "object" || method === null || (method as { id?: string }).id !== methodId) {
      return method;
    }

    return {
      ...(method as Record<string, unknown>),
      type,
      label,
      bankName,
      accountNumber,
      accountHolder,
      qrisLabel,
      enabled: true,
    };
  });

  await upsertManualPayment(
    {
      ...previousContent,
      manualPayment: {
        ...manualPayment,
        enabled: true,
        paymentMethods,
      },
    },
    tenantId,
    state.existing?.id,
  );
}

export async function deleteManualPaymentMethodAction(formData: FormData): Promise<void> {
  const state = await getThemeSettingsForCurrentTenant();
  if (!state) return;
  const tenantId = state.context.tenant?.id;
  if (!tenantId) return;

  const previousContent = state.existing?.content_json ?? {};
  const manualPayment = ((previousContent.manualPayment as Record<string, unknown> | undefined) ?? {});
  const existingMethods = Array.isArray(manualPayment.paymentMethods) ? manualPayment.paymentMethods : [];
  const methodId = String(formData.get("method_id") ?? "");
  const paymentMethods = existingMethods.filter((method) => {
    return typeof method === "object" && method !== null && (method as { id?: string }).id !== methodId;
  });

  await upsertManualPayment(
    {
      ...previousContent,
      manualPayment: {
        ...manualPayment,
        paymentMethods,
      },
    },
    tenantId,
    state.existing?.id,
  );
}
