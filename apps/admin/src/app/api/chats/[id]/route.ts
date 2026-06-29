import { NextRequest, NextResponse } from "next/server";
import { getCurrentTenantContext } from "@/lib/rbac";
import { serviceHeaders } from "@/lib/postgrest-service";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const context = await getCurrentTenantContext();
  const tenantId = req.nextUrl.searchParams.get("tenant_id");
  const { id } = await params;
  if (!context.tenant || tenantId !== context.tenant.id) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const conversation = await fetch(`${POSTGREST_URL}/chat_conversation?id=eq.${id}&tenant_id=eq.${tenantId}&select=id&limit=1`, { headers: serviceHeaders(), cache: "no-store" });
  if (!conversation.ok || (await conversation.json()).length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const response = await fetch(`${POSTGREST_URL}/chat_message?conversation_id=eq.${id}&sender_type=in.(customer,merchant)&select=*&order=created_at.asc`, { headers: serviceHeaders(), cache: "no-store" });
  return NextResponse.json({ messages: response.ok ? await response.json() : [] });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const context = await getCurrentTenantContext();
  const tenantId = req.nextUrl.searchParams.get("tenant_id");
  const { id } = await params;
  if (!context.tenant || tenantId !== context.tenant.id) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const content = String(body?.content ?? "").trim();
  if (!content) return NextResponse.json({ error: "Pesan kosong" }, { status: 400 });
  const conversation = await fetch(`${POSTGREST_URL}/chat_conversation?id=eq.${id}&tenant_id=eq.${tenantId}&select=id&limit=1`, { headers: serviceHeaders(), cache: "no-store" });
  if (!conversation.ok || (await conversation.json()).length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const response = await fetch(`${POSTGREST_URL}/chat_message`, { method: "POST", headers: serviceHeaders({ "Content-Type": "application/json", Prefer: "return=representation" }), body: JSON.stringify({ conversation_id: id, sender_type: "merchant", sender_name: context.tenant.name, content }) });
  await fetch(`${POSTGREST_URL}/chat_conversation?id=eq.${id}`, { method: "PATCH", headers: serviceHeaders({ "Content-Type": "application/json" }), body: JSON.stringify({ updated_at: new Date().toISOString(), status: "open" }) });
  return response.ok ? NextResponse.json((await response.json())[0]) : NextResponse.json({ error: "Gagal mengirim" }, { status: 500 });
}
