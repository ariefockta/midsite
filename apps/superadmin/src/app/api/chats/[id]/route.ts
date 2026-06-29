import { NextRequest, NextResponse } from "next/server";
import { serviceHeaders } from "@/lib/postgrest";
import { getSuperadminSession } from "@/lib/session";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getSuperadminSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const [conversationRes, messagesRes] = await Promise.all([
    fetch(`${POSTGREST_URL}/support_conversation?id=eq.${encodeURIComponent(id)}&select=*,tenant:tenant_id(name,subdomain)&limit=1`, { headers: serviceHeaders(), cache: "no-store" }),
    fetch(`${POSTGREST_URL}/support_message?conversation_id=eq.${encodeURIComponent(id)}&select=*&order=created_at.asc`, { headers: serviceHeaders(), cache: "no-store" }),
  ]);
  const conversation = conversationRes.ok ? (await conversationRes.json())[0] ?? null : null;
  const messages = messagesRes.ok ? await messagesRes.json() : [];
  return NextResponse.json({ conversation, messages });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getSuperadminSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const content = String(body?.content ?? "").trim();
  if (!content) return NextResponse.json({ error: "Pesan kosong" }, { status: 400 });
  const res = await fetch(`${POSTGREST_URL}/support_message`, {
    method: "POST",
    headers: serviceHeaders("return=representation"),
    body: JSON.stringify({
      conversation_id: id,
      sender_type: "superadmin",
      sender_name: "Admin Platform",
      content,
    }),
  });
  if (!res.ok) return NextResponse.json({ error: "Gagal mengirim pesan" }, { status: 500 });
  await fetch(`${POSTGREST_URL}/support_conversation?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: serviceHeaders(),
    body: JSON.stringify({ status: "open", updated_at: new Date().toISOString() }),
  });
  return NextResponse.json((await res.json())[0]);
}

export async function PATCH(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getSuperadminSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const res = await fetch(`${POSTGREST_URL}/support_conversation?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: serviceHeaders(),
    body: JSON.stringify({ status: "closed", updated_at: new Date().toISOString() }),
  });
  if (!res.ok) return NextResponse.json({ error: "Gagal menutup chat" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
