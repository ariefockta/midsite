"use server";

import { revalidatePath } from "next/cache";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { getTenantQuota } from "@/lib/quota";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_URL = process.env.INSFORGE_URL ?? "http://localhost:7130";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

async function resolveUserId(email: string, password: string): Promise<string> {
  try {
    const signupRes = await fetch(`${INSFORGE_URL}/api/auth/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
    if (signupRes.ok) {
      const data = await signupRes.json();
      const userId = String(data?.user?.id ?? "");
      if (userId) return userId;
    }
  } catch {
    // noop: fallback to login below
  }

  try {
    const loginRes = await fetch(`${INSFORGE_URL}/api/auth/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
    if (loginRes.ok) {
      const data = await loginRes.json();
      return String(data?.user?.id ?? "");
    }
  } catch {
    // noop
  }

  return "";
}

export async function addStaffAction(formData: FormData): Promise<void> {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) return;

  const tenantId = String(formData.get("tenant_id") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "").trim();
  if (tenantId !== ctx.tenant.id) return;

  const selectedRole = String(formData.get("role") ?? "staff");
  const role = selectedRole === "admin" && ctx.role === "owner" ? "admin" : "staff";

  if (!tenantId || !displayName || !email || !password) return;
  const quota = await getTenantQuota(ctx.tenant.id);
  if (!quota.canAddStaff) {
    console.error("Failed to add staff: quota exceeded", {
      tenantId,
      plan: quota.planId,
      current: quota.staffCount,
      limit: quota.plan.maxStaff,
    });
    return;
  }

  const userId = await resolveUserId(email, password);
  if (!userId) {
    console.error("Failed to add staff: cannot resolve user_id from auth service");
    return;
  }

  const bodyWithName: Record<string, unknown> = {
    tenant_id: tenantId,
    user_id: userId,
    role,
    status: "active",
    display_name: displayName,
    email,
  };
  const bodyWithoutName: Record<string, unknown> = {
    tenant_id: tenantId,
    user_id: userId,
    role,
    status: "active",
  };

  let res = await fetch(`${POSTGREST_URL}/user_membership`, {
    method: "POST",
    headers: { ...authHeaders(), Prefer: "return=minimal" },
    body: JSON.stringify(bodyWithName),
  });

  if (!res.ok) {
    const errText = await res.text();
    const unknownDisplayName =
      errText.toLowerCase().includes("display_name") &&
      errText.toLowerCase().includes("column");

    if (unknownDisplayName) {
      res = await fetch(`${POSTGREST_URL}/user_membership`, {
        method: "POST",
        headers: { ...authHeaders(), Prefer: "return=minimal" },
        body: JSON.stringify(bodyWithoutName),
      });
    } else {
      console.error("Failed to add staff:", res.status, errText);
      return;
    }
  }

  if (!res.ok) {
    console.error("Failed to add staff:", res.status, await res.text());
    return;
  }

  revalidatePath("/staff");
}

export async function removeStaffAction(formData: FormData): Promise<void> {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) return;

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const checkRes = await fetch(
    `${POSTGREST_URL}/user_membership?id=eq.${encodeURIComponent(id)}&select=id,tenant_id,role&limit=1`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!checkRes.ok) return;
  const rows = (await checkRes.json()) as Array<{ id: string; tenant_id: string; role: string }>;
  const target = rows[0];
  if (!target || target.tenant_id !== ctx.tenant.id) return;

  // Owner is immutable from this endpoint.
  if (target.role === "owner") return;
  // Admin can only remove staff. Owner can remove admin/staff.
  if (ctx.role !== "owner" && target.role !== "staff") return;

  const res = await fetch(`${POSTGREST_URL}/user_membership?id=eq.${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  if (!res.ok) {
    console.error("Failed to remove staff:", res.status, await res.text());
    return;
  }

  revalidatePath("/staff");
}
