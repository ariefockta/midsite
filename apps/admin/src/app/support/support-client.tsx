"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Conversation { id: string; subject: string; status: "open" | "closed"; updated_at: string }
interface Message { id: string; sender_type: "merchant" | "superadmin"; sender_name: string; content: string; created_at: string }

export function SupportClient({ tenantName, canUseChat }: { tenantName: string; canUseChat: boolean }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [newChat, setNewChat] = useState(false);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const query = selected ? `?conversation_id=${encodeURIComponent(selected)}` : "";
    const response = await fetch(`/api/support${query}`, { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    setConversations(data.conversations ?? []);
    setSelected((current) => current ?? data.conversation?.id ?? null);
    setMessages(data.messages ?? []);
  }, [selected]);

  useEffect(() => { void load(); const timer = setInterval(load, 3000); return () => clearInterval(timer); }, [load]);
  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [messages]);

  async function send() {
    const text = content.trim();
    if (!text || sending || !canUseChat) return;
    setSending(true);
    const response = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newChat ? { subject, content: text } : { conversation_id: selected, content: text }),
    });
    if (response.ok) {
      const data = await response.json();
      setSelected(data.conversation_id);
      setContent("");
      setSubject("");
      setNewChat(false);
      await load();
    }
    setSending(false);
  }

  const active = conversations.find((item) => item.id === selected);
  return (
    <div className="flex min-h-[calc(100dvh-8rem)] flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-headline-md font-bold">Live Support Midsite</h1><p className="mt-1 text-body-md text-on-surface-variant">Kanal khusus {tenantName} dengan super admin.</p></div>
        <button onClick={() => { setNewChat(true); setSelected(null); setMessages([]); }} className="rounded-full bg-primary px-5 py-2.5 font-semibold text-on-primary">Mulai chat baru</button>
      </div>
      <div className="grid min-h-[600px] overflow-hidden rounded-2xl border border-outline-variant/20 bg-white shadow-card lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="max-h-56 overflow-y-auto border-b border-outline-variant/20 lg:max-h-none lg:border-b-0 lg:border-r">
          {conversations.map((item) => <button key={item.id} onClick={() => { setNewChat(false); setSelected(item.id); }} className={`w-full border-b border-outline-variant/10 p-4 text-left ${selected === item.id ? "bg-primary/10" : "hover:bg-surface-container-low"}`}><div className="flex gap-2"><strong className="flex-1 truncate">{item.subject}</strong><span className={`h-2.5 w-2.5 rounded-full ${item.status === "open" ? "bg-tertiary" : "bg-outline"}`} /></div><p className="mt-1 text-label-sm text-on-surface-variant">{item.status === "open" ? "Aktif" : "Ditutup"} · {new Date(item.updated_at).toLocaleDateString("id-ID")}</p></button>)}
          {conversations.length === 0 && <p className="p-5 text-center text-on-surface-variant">Belum ada chat.</p>}
        </aside>
        <section className="flex min-w-0 flex-col">
          <header className="border-b border-outline-variant/20 p-4"><strong>{newChat ? "Chat baru" : active?.subject || "Pilih percakapan"}</strong><p className="text-body-sm text-on-surface-variant">{newChat ? "Jelaskan topik dan kendala Anda." : active?.status === "closed" ? "Ditutup oleh super admin. Balas untuk membuka kembali." : "Aktif"}</p></header>
          {newChat && <div className="border-b border-outline-variant/20 p-4"><input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} placeholder="Judul/topik bantuan" className="w-full rounded-xl border border-outline-variant px-4 py-3 outline-none focus:border-primary" /></div>}
          <div className="flex-1 space-y-3 overflow-y-auto bg-surface-container-low p-4 sm:p-6">
            {messages.map((message) => { const merchant = message.sender_type === "merchant"; return <div key={message.id} className={`flex ${merchant ? "justify-start" : "justify-end"}`}><div className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${merchant ? "rounded-tl-sm border bg-white" : "rounded-tr-sm bg-primary text-on-primary"}`}><p className="text-label-sm font-semibold opacity-70">{message.sender_name}</p><p className="mt-1 whitespace-pre-wrap">{message.content}</p></div></div>; })}
            <div ref={endRef} />
          </div>
          {(newChat || selected) && <div className="flex gap-2 border-t p-3"><textarea value={content} onChange={(e) => setContent(e.target.value)} rows={1} placeholder="Tulis pesan..." className="min-w-0 flex-1 resize-none rounded-xl border px-4 py-3" /><button onClick={() => void send()} disabled={!content.trim() || sending || (newChat && !subject.trim())} className="rounded-xl bg-primary px-4 text-on-primary disabled:opacity-50"><span className="material-symbols-outlined">send</span></button></div>}
        </section>
      </div>
    </div>
  );
}
