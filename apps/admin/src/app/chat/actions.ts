"use server";

import { adminListTenants } from "@/lib/insforge";
import { revalidatePath } from "next/cache";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function headers(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

export async function sendMerchantChatReply(formData: FormData): Promise<void> {
  const tenant = (await adminListTenants())[0];
  const conversationId = String(formData.get("conversation_id") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();

  if (!tenant || !conversationId || !content) return;

  await fetch(`${POSTGREST_URL}/chat_message`, {
    method: "POST",
    headers: { ...headers(), Prefer: "return=minimal" },
    body: JSON.stringify({
      conversation_id: conversationId,
      sender_type: "merchant",
      sender_name: tenant.name,
      content,
    }),
  });

  await fetch(`${POSTGREST_URL}/chat_conversation?id=eq.${encodeURIComponent(conversationId)}`, {
    method: "PATCH",
    headers: { ...headers(), Prefer: "return=minimal" },
    body: JSON.stringify({ status: "open", updated_at: new Date().toISOString() }),
  });

  revalidatePath("/chat");
}

export async function closeChatConversation(formData: FormData): Promise<void> {
  const conversationId = String(formData.get("conversation_id") ?? "").trim();
  if (!conversationId) return;

  await fetch(`${POSTGREST_URL}/chat_conversation?id=eq.${encodeURIComponent(conversationId)}`, {
    method: "PATCH",
    headers: { ...headers(), Prefer: "return=minimal" },
    body: JSON.stringify({ status: "closed", updated_at: new Date().toISOString() }),
  });

  revalidatePath("/chat");
}
