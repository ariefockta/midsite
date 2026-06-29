"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCustomerSession, setCustomerSession } from "@/lib/customer-session";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function updateCustomerProfile(formData: FormData): Promise<void> {
  const session = await getCustomerSession();
  if (!session) return;

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim().replace(/[^\d+]/g, "");
  const next = String(formData.get("next") ?? "").trim();
  if (!phone) return;

  await fetch(
    `${POSTGREST_URL}/customer?id=eq.${encodeURIComponent(session.id)}&tenant_id=eq.${encodeURIComponent(session.tenantId)}`,
    {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json", Prefer: "return=minimal" }),
      body: JSON.stringify({ name, phone }),
    },
  );

  await setCustomerSession({ ...session, name });
  revalidatePath("/account");
  revalidatePath("/account/addresses");
  revalidatePath("/account/profile");

  if (next.startsWith("/") && !next.startsWith("//")) {
    redirect(next as never);
  }
}

export async function addCustomerAddress(formData: FormData): Promise<void> {
  const session = await getCustomerSession();
  if (!session) return;

  const label = String(formData.get("label") ?? "").trim() || "Alamat";
  const recipient = String(formData.get("recipient") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim().replace(/[^\d+]/g, "");
  const addressLine = String(formData.get("address_line") ?? "").trim();
  const province = String(formData.get("province") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const district = String(formData.get("district") ?? "").trim();
  const village = String(formData.get("village") ?? "").trim();
  const postalCode = String(formData.get("postal_code") ?? "").trim();

  if (!recipient || !phone || !addressLine || !province || !city || !district || !village || !postalCode) return;

  const existingRes = await fetch(
    `${POSTGREST_URL}/address?tenant_id=eq.${encodeURIComponent(session.tenantId)}&customer_id=eq.${encodeURIComponent(session.id)}&select=id`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  const existing = existingRes.ok ? await existingRes.json() as unknown[] : [];
  const makePrimary = formData.get("is_primary") === "on" || existing.length === 0;
  if (makePrimary) {
    await fetch(
      `${POSTGREST_URL}/address?tenant_id=eq.${encodeURIComponent(session.tenantId)}&customer_id=eq.${encodeURIComponent(session.id)}&is_primary=eq.true`,
      {
        method: "PATCH",
        headers: serviceHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ is_primary: false }),
      },
    );
  }

  await fetch(`${POSTGREST_URL}/address`, {
    method: "POST",
    headers: serviceHeaders({ "Content-Type": "application/json", Prefer: "return=minimal" }),
    body: JSON.stringify({
      tenant_id: session.tenantId,
      customer_id: session.id,
      label,
      recipient,
      phone,
      address_line: addressLine,
      province,
      city,
      district,
      village,
      postal_code: postalCode,
      is_primary: makePrimary,
    }),
  });

  revalidatePath("/account");
  revalidatePath("/account/addresses");
}

export async function setPrimaryAddress(formData: FormData): Promise<void> {
  const session = await getCustomerSession();
  if (!session) return;
  const addressId = String(formData.get("address_id") ?? "");
  if (!addressId) return;

  await fetch(
    `${POSTGREST_URL}/address?tenant_id=eq.${encodeURIComponent(session.tenantId)}&customer_id=eq.${encodeURIComponent(session.id)}&is_primary=eq.true`,
    {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ is_primary: false }),
    },
  );
  await fetch(
    `${POSTGREST_URL}/address?id=eq.${encodeURIComponent(addressId)}&tenant_id=eq.${encodeURIComponent(session.tenantId)}&customer_id=eq.${encodeURIComponent(session.id)}`,
    {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ is_primary: true }),
    },
  );
  revalidatePath("/account");
}

export async function deleteCustomerAddress(formData: FormData): Promise<void> {
  const session = await getCustomerSession();
  if (!session) return;
  const addressId = String(formData.get("address_id") ?? "");
  if (!addressId) return;

  const currentResponse = await fetch(
    `${POSTGREST_URL}/address?id=eq.${encodeURIComponent(addressId)}&tenant_id=eq.${encodeURIComponent(session.tenantId)}&customer_id=eq.${encodeURIComponent(session.id)}&select=id,is_primary&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  const current = currentResponse.ok ? (await currentResponse.json())[0] : null;
  if (!current) return;

  await fetch(
    `${POSTGREST_URL}/address?id=eq.${encodeURIComponent(addressId)}&tenant_id=eq.${encodeURIComponent(session.tenantId)}&customer_id=eq.${encodeURIComponent(session.id)}`,
    { method: "DELETE", headers: serviceHeaders() },
  );

  if (current.is_primary) {
    const replacementResponse = await fetch(
      `${POSTGREST_URL}/address?tenant_id=eq.${encodeURIComponent(session.tenantId)}&customer_id=eq.${encodeURIComponent(session.id)}&select=id&order=created_at.desc&limit=1`,
      { headers: serviceHeaders(), cache: "no-store" },
    );
    const replacement = replacementResponse.ok ? (await replacementResponse.json())[0] : null;
    if (replacement?.id) {
      await fetch(`${POSTGREST_URL}/address?id=eq.${encodeURIComponent(replacement.id)}`, {
        method: "PATCH",
        headers: serviceHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ is_primary: true }),
      });
    }
  }

  revalidatePath("/account");
  revalidatePath("/account/addresses");
}
