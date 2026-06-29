"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Conversation { id: string; customer_name: string; customer_email: string; status: string; updated_at: string }
interface Message { id: string; sender_type: "customer" | "merchant" | "system"; sender_name: string; content: string; created_at: string }

export function ChatClient({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    const response = await fetch(`/api/chats?tenant_id=${tenantId}`, { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    setConversations(data.conversations ?? []);
    setSelected((current) => current ?? data.conversations?.[0]?.id ?? null);
  }, [tenantId]);

  const loadMessages = useCallback(async () => {
    if (!selected) return;
    const response = await fetch(`/api/chats/${selected}?tenant_id=${tenantId}`, { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    setMessages(data.messages ?? []);
  }, [selected, tenantId]);

  useEffect(() => {
    void loadConversations();
    const timer = setInterval(loadConversations, 5000);
    return () => clearInterval(timer);
  }, [loadConversations]);
  useEffect(() => {
    void loadMessages();
    const timer = setInterval(loadMessages, 2500);
    return () => clearInterval(timer);
  }, [loadMessages]);
  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [messages]);

  async function send() {
    const text = content.trim();
    if (!selected || !text || sending) return;
    setSending(true);
    const response = await fetch(`/api/chats/${selected}?tenant_id=${tenantId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text, sender_name: tenantName }),
    });
    if (response.ok) {
      setContent("");
      await loadMessages();
    }
    setSending(false);
  }

  const activeConversation = conversations.find((item) => item.id === selected);
  return (
    <div className="flex min-h-[calc(100dvh-8rem)] flex-col gap-4">
      <div><h1 className="text-headline-md font-bold">Live Chat Pelanggan</h1><p className="mt-1 text-body-md text-on-surface-variant">Percakapan storefront {tenantName} diperbarui otomatis.</p></div>
      <div className="grid min-h-0 flex-1 overflow-hidden rounded-2xl border border-outline-variant/20 bg-surface-container-lowest shadow-card lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="max-h-64 overflow-y-auto border-b border-outline-variant/20 lg:max-h-none lg:border-b-0 lg:border-r">
          {conversations.map((conversation) => <button key={conversation.id} onClick={() => setSelected(conversation.id)} className={`w-full border-b border-outline-variant/10 p-4 text-left ${selected === conversation.id ? "bg-primary/10" : "hover:bg-surface-container-low"}`}><div className="flex justify-between gap-2"><strong className="truncate text-body-md">{conversation.customer_name || "Customer"}</strong><span className={`h-2.5 w-2.5 rounded-full ${conversation.status === "open" ? "bg-tertiary" : "bg-outline"}`} /></div><p className="mt-1 truncate text-body-sm text-on-surface-variant">{conversation.customer_email || "Tanpa email"}</p></button>)}
          {conversations.length === 0 && <p className="p-6 text-center text-on-surface-variant">Belum ada percakapan.</p>}
        </aside>
        <section className="flex min-h-[520px] min-w-0 flex-col">
          <header className="border-b border-outline-variant/20 p-4"><strong>{activeConversation?.customer_name || "Pilih percakapan"}</strong><p className="text-body-sm text-on-surface-variant">{activeConversation?.customer_email}</p></header>
          <div className="flex-1 space-y-3 overflow-y-auto bg-surface-container-low p-4">
            {messages.map((message) => {
              const fromCustomer = message.sender_type === "customer";
              return <div key={message.id} className={`flex ${fromCustomer ? "justify-start" : "justify-end"}`}><div className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${fromCustomer ? "rounded-tl-sm border border-outline-variant/20 bg-white text-on-surface" : "rounded-tr-sm bg-primary text-on-primary"}`}><p className="text-[11px] font-semibold opacity-70">{message.sender_name || (fromCustomer ? "Customer" : tenantName)}</p><p className="mt-1 whitespace-pre-wrap text-body-sm">{message.content}</p><p className="mt-1 text-[10px] opacity-60">{new Date(message.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</p></div></div>;
            })}
            <div ref={endRef} />
          </div>
          {selected && activeConversation?.status === "open" && <div className="flex gap-2 border-t border-outline-variant/20 p-3"><textarea value={content} onChange={(event) => setContent(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} rows={1} placeholder="Balas pelanggan..." className="min-w-0 flex-1 resize-none rounded-xl border border-outline-variant px-4 py-3 outline-none focus:border-primary" /><button onClick={() => void send()} disabled={!content.trim() || sending} className="rounded-xl bg-primary px-4 text-on-primary disabled:opacity-50"><span className="material-symbols-outlined">send</span></button></div>}
        </section>
      </div>
    </div>
  );
}
