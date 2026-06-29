import { NextResponse } from "next/server";
import { serviceHeaders } from "@/lib/postgrest";
import { getSuperadminSession } from "@/lib/session";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function GET() {
  if (!(await getSuperadminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const conversationsRes = await fetch(
    `${POSTGREST_URL}/support_conversation?select=*,tenant:tenant_id(name,subdomain)&order=updated_at.desc`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!conversationsRes.ok) {
    const detail = await conversationsRes.text();
    return NextResponse.json({ error: "Failed to load chats", detail }, { status: 500 });
  }
  const conversations = await conversationsRes.json();
  const lastMessages = await Promise.all(conversations.map(async (conversation: { id: string }) => {
    const res = await fetch(
      `${POSTGREST_URL}/support_message?conversation_id=eq.${conversation.id}&select=conversation_id,content,sender_name,created_at&order=created_at.desc&limit=1`,
      { headers: serviceHeaders(), cache: "no-store" },
    );
    const rows = res.ok ? await res.json() : [];
    return rows[0] ?? null;
  }));
  return NextResponse.json({ conversations, lastMessages: lastMessages.filter(Boolean) });
}
