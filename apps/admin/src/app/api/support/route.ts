import { NextRequest, NextResponse } from "next/server";
import { getCurrentTenantContext } from "@/lib/rbac";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function headers(prefer?: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    ...(INSFORGE_SERVICE_KEY ? { Authorization: `Bearer ${INSFORGE_SERVICE_KEY}` } : {}),
    ...(prefer ? { Prefer: prefer } : {}),
  };
}

export async function GET(request: NextRequest) {
  const context = await getCurrentTenantContext();
  if (!context.tenant) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const selectedId = request.nextUrl.searchParams.get("conversation_id");

  const conversationsResponse = await fetch(
    `${POSTGREST_URL}/support_conversation?tenant_id=eq.${context.tenant.id}&select=*&order=updated_at.desc`,
    { headers: headers(), cache: "no-store" },
  );
  const conversations = conversationsResponse.ok ? await conversationsResponse.json() : [];
  const conversation = selectedId
    ? conversations.find((item: { id: string }) => item.id === selectedId)
    : conversations[0] ?? null;
  if (!conversation) return NextResponse.json({ conversations, conversation: null, messages: [] });

  const messagesResponse = await fetch(
    `${POSTGREST_URL}/support_message?conversation_id=eq.${conversation.id}&select=*&order=created_at.asc`,
    { headers: headers(), cache: "no-store" },
  );
  return NextResponse.json({ conversations, conversation, messages: messagesResponse.ok ? await messagesResponse.json() : [] });
}

export async function POST(request: NextRequest) {
  const context = await getCurrentTenantContext();
  if (!context.tenant) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const content = String(body?.content ?? "").trim();
  const subject = String(body?.subject ?? "").trim().slice(0, 120) || "Bantuan Midsite";
  if (!content) return NextResponse.json({ error: "Pesan kosong" }, { status: 400 });

  let conversationId = String(body?.conversation_id ?? "");
  if (conversationId) {
    const ownedResponse = await fetch(
      `${POSTGREST_URL}/support_conversation?id=eq.${encodeURIComponent(conversationId)}&tenant_id=eq.${context.tenant.id}&select=id&limit=1`,
      { headers: headers(), cache: "no-store" },
    );
    if (!ownedResponse.ok || (await ownedResponse.json()).length === 0) {
      return NextResponse.json({ error: "Percakapan tidak ditemukan" }, { status: 404 });
    }
  } else {
    const conversationResponse = await fetch(`${POSTGREST_URL}/support_conversation`, {
      method: "POST",
      headers: headers("return=representation"),
      body: JSON.stringify({ tenant_id: context.tenant.id, subject, status: "open" }),
    });
    if (!conversationResponse.ok) return NextResponse.json({ error: "Gagal membuat percakapan" }, { status: 500 });
    conversationId = (await conversationResponse.json())[0]?.id;
  }

  const messageResponse = await fetch(`${POSTGREST_URL}/support_message`, {
    method: "POST",
    headers: headers("return=representation"),
    body: JSON.stringify({
      conversation_id: conversationId,
      sender_type: "merchant",
      sender_name: context.displayName || context.tenant.name,
      content,
    }),
  });
  if (!messageResponse.ok) return NextResponse.json({ error: "Gagal mengirim pesan" }, { status: 500 });

  await fetch(`${POSTGREST_URL}/support_conversation?id=eq.${conversationId}`, {
    method: "PATCH",
    headers: headers(),
    body: JSON.stringify({ status: "open", updated_at: new Date().toISOString() }),
  });
  return NextResponse.json({ conversation_id: conversationId, message: (await messageResponse.json())[0] }, { status: 201 });
}
