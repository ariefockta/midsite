"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const POSTGREST_URL = process.env.NEXT_PUBLIC_POSTGREST_URL ?? "http://localhost:5430";

interface Conversation {
  id: string;
  tenant_id: string;
  customer_name: string;
  customer_email: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface LastMessage {
  conversation_id: string;
  content: string;
  sender_name: string;
  created_at: string;
}

export default function ChatsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [lastMessages, setLastMessages] = useState<Record<string, LastMessage>>({});
  const [loading, setLoading] = useState(true);

  const fetchConversations = async () => {
    try {
      const res = await fetch(
        `${POSTGREST_URL}/chat_conversation?status=eq.open&select=*&order=updated_at.desc`,
        { cache: "no-store" },
      );
      if (res.ok) {
        const data: Conversation[] = await res.json();
        setConversations(data);

        // Fetch last message for each conversation
        const msgMap: Record<string, LastMessage> = {};
        await Promise.all(
          data.map(async (conv) => {
            const msgRes = await fetch(
              `${POSTGREST_URL}/chat_message?conversation_id=eq.${conv.id}&select=conversation_id,content,sender_name,created_at&order=created_at.desc&limit=1`,
              { cache: "no-store" },
            );
            if (msgRes.ok) {
              const msgs = await msgRes.json();
              if (msgs.length > 0) {
                msgMap[conv.id] = msgs[0];
              }
            }
          }),
        );
        setLastMessages(msgMap);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 5000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Live Chat</h1>
          <p className="text-on-surface-variant text-sm mt-1">Semua percakapan aktif dari seluruh tenant</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-tertiary/10 text-tertiary rounded-full text-sm font-medium">
          <span className="w-2 h-2 bg-tertiary rounded-full animate-pulse" />
          {conversations.length} aktif
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-3 border-tertiary/30 border-t-tertiary rounded-full animate-spin" />
        </div>
      ) : conversations.length === 0 ? (
        <div className="text-center py-20 text-on-surface-variant">
          <span className="material-symbols-outlined text-[48px] mb-4 block opacity-40">forum</span>
          <p className="text-lg">Belum ada percakapan aktif</p>
        </div>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => {
            const lastMsg = lastMessages[conv.id];
            return (
              <Link
                key={conv.id}
                href={`/chats/${conv.id}` as never}
                className="flex items-center gap-4 p-4 rounded-xl border border-outline-variant/30 bg-surface-container-lowest hover:bg-surface-container transition-all group"
              >
                <div className="w-11 h-11 rounded-full bg-tertiary/10 text-tertiary flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-[22px]">person</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-on-surface text-sm truncate">{conv.customer_name || "Customer"}</p>
                    <span className="text-[11px] text-on-surface-variant flex-shrink-0 ml-2">
                      {lastMsg ? formatTime(lastMsg.created_at) : formatTime(conv.created_at)}
                    </span>
                  </div>
                  <p className="text-[12px] text-on-surface-variant truncate mt-0.5">
                    Tenant: {conv.tenant_id.slice(0, 8)}...
                  </p>
                  {lastMsg && (
                    <p className="text-sm text-on-surface-variant truncate mt-1">
                      <span className="font-medium">{lastMsg.sender_name}:</span> {lastMsg.content}
                    </p>
                  )}
                </div>
                <span className="material-symbols-outlined text-on-surface-variant group-hover:text-tertiary transition-colors">
                  chevron_right
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
