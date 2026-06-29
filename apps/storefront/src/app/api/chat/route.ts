// Chat API — storefront
// GET: fetch messages for a conversation (by conversation_id query param)
// POST: create conversation (if new) + send message

import { NextRequest, NextResponse } from "next/server";
import { TENANT_HEADER } from "@/lib/tenant";
import { serviceHeaders } from "@/lib/postgrest-service";
import { grantChatAccess, hasChatAccess } from "@/lib/chat-access";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function GET(req: NextRequest) {
  const conversationId = req.nextUrl.searchParams.get("conversation_id");
  if (!conversationId) {
    return NextResponse.json({ error: "conversation_id required" }, { status: 400 });
  }
  if (!(await hasChatAccess(conversationId))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const res = await fetch(
    `${POSTGREST_URL}/chat_message?conversation_id=eq.${conversationId}&select=*&order=created_at.asc`,
    { headers: serviceHeaders(), cache: "no-store" },
  );

  if (!res.ok) {
    return NextResponse.json([], { status: 200 });
  }

  return NextResponse.json(await res.json());
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const { conversation_id, tenant_id, customer_name, customer_email, sender_name, content } = body;

  // Resolve tenant_id: prefer body, fallback to header
  const resolvedTenantId = tenant_id || req.headers.get(TENANT_HEADER) || "";

  if (!content) {
    return NextResponse.json({ error: "content is required" }, { status: 400 });
  }

  let activeConversationId = conversation_id;
  if (activeConversationId && !(await hasChatAccess(activeConversationId))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  // If no conversation_id, create a new conversation
  if (!activeConversationId) {
    if (!resolvedTenantId) {
      return NextResponse.json({ error: "tenant_id is required to start a conversation" }, { status: 400 });
    }

    const convRes = await fetch(`${POSTGREST_URL}/chat_conversation`, {
      method: "POST",
      headers: serviceHeaders({ "Content-Type": "application/json", Prefer: "return=representation" }),
      body: JSON.stringify({
        tenant_id: resolvedTenantId,
        customer_name: customer_name || "Customer",
        customer_email: customer_email || "",
        status: "open",
      }),
    });

    if (!convRes.ok) {
      const errText = await convRes.text();
      return NextResponse.json({ error: "Failed to create conversation", detail: errText }, { status: 500 });
    }

    const conversations = await convRes.json();
    activeConversationId = conversations[0]?.id;
    if (activeConversationId) await grantChatAccess(activeConversationId);
  }

  if (!activeConversationId) {
    return NextResponse.json({ error: "Could not resolve conversation" }, { status: 500 });
  }

  // Insert the message
  const msgRes = await fetch(`${POSTGREST_URL}/chat_message`, {
    method: "POST",
    headers: serviceHeaders({ "Content-Type": "application/json", Prefer: "return=representation" }),
    body: JSON.stringify({
      conversation_id: activeConversationId,
      sender_type: "customer",
      sender_name: sender_name || customer_name || "Customer",
      content,
    }),
  });

  if (!msgRes.ok) {
    const errText = await msgRes.text();
    return NextResponse.json({ error: "Failed to send message", detail: errText }, { status: 500 });
  }

  await fetch(`${POSTGREST_URL}/chat_conversation?id=eq.${encodeURIComponent(activeConversationId)}`, {
    method: "PATCH",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ status: "open", updated_at: new Date().toISOString() }),
  });

  const messages = await msgRes.json();
  return NextResponse.json({
    conversation_id: activeConversationId,
    message: messages[0] ?? {},
  }, { status: 201 });
}
