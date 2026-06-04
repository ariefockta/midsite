// Customer session — read from cookie per tenant (Req 14.3)
import "server-only";
import { cookies } from "next/headers";

export interface CustomerSession {
  userId: string;
  email: string;
  tenantId: string;
  accessToken: string;
}

export async function getCustomerSession(tenantId: string): Promise<CustomerSession | null> {
  const store = await cookies();
  const raw = store.get(`midsite_customer_${tenantId.replace(/-/g, "")}`)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CustomerSession;
  } catch {
    return null;
  }
}
