"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const POSTGREST_URL = process.env.NEXT_PUBLIC_POSTGREST_URL ?? "http://localhost:5430";

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_type: "customer" | "merchant" | "system";
  sender_name: string;
  content: string;
  created_at: string;
}

interface Conversation {
  id: string;
  tenant_id: string;
  customer_name: string;
  customer_email: string;
  status: string;
  created_at: string;
}

export default function ChatDetailPage() {
  const params = useParams();
  const conversationId = params.id as string;

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchConversation = async () => {
    try {
      const res = await fetch(
        `${POSTGREST_URL}/chat_conversation?id=eq.${conversationId}&select=*`,
        { cache: "no-store" },
      );
      if (res.ok) {
        const data = await res.json();
        if (data.length > 0) setConversation(data[0]);
      }
    } catch {
      // silent
    }
  };

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(
        `${POSTGREST_URL}/chat_message?conversation_id=eq.${conversationId}&select=*&order=created_at.asc`,
        { cache: "no-store" },
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setMessages(data);
      }
    } catch {
      // silent
    }
  }, [conversationId]);

  useEffect(() => {
    fetchConversation();
    fetchMessages();
    pollRef.current = setInterval(fetchMessages, 3000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [conversationId, fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const text = inputValue.trim();
    if (!text || sending) return;

    setSending(true);
    try {
      const res = await fetch(`${POSTGREST_URL}/chat_message`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify({
          conversation_id: conversationId,
          sender_type: "system",
          sender_name: "Admin Platform",
          content: text,
        }),
      });

      if (res.ok) {
        setInputValue("");
        await fetchMessages();
      }
    } catch {
      // silent
    } finally {
      setSending(false);
    }
  };

  const handleClose = async () => {
    await fetch(`${POSTGREST_URL}/chat_conversation?id=eq.${conversationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "closed", updated_at: new Date().toISOString() }),
    });
    fetchConversation();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString("id-ID", { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-80px)]">
      {/* Header */}
      <div className="flex items-center gap-4 pb-4 border-b border-outline-variant/30 mb-4">
        <Link
          href="/chats"
          className="w-9 h-9 rounded-lg bg-surface-container-highest flex items-center justify-center hover:bg-outline-variant/30 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </Link>
        <div className="flex-1">
          <h1 className="text-lg font-bold text-on-surface">
            {conversation?.customer_name || "Loading..."}
          </h1>
          <p className="text-[12px] text-on-surface-variant">
            {conversation?.customer_email || conversation?.tenant_id?.slice(0, 8) + "..."}
            {conversation?.status === "closed" && (
              <span className="ml-2 px-2 py-0.5 bg-error/10 text-error rounded-full text-[11px] font-medium">Closed</span>
            )}
          </p>
        </div>
        {conversation?.status === "open" && (
          <button
            onClick={handleClose}
            className="px-3 py-1.5 text-sm bg-error/10 text-error rounded-lg hover:bg-error/20 transition-colors font-medium"
          >
            Tutup Chat
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pb-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-2 ${msg.sender_type === "customer" ? "" : "justify-end"}`}
          >
            {msg.sender_type === "customer" && (
              <div className="w-8 h-8 rounded-full bg-tertiary/10 text-tertiary flex items-center justify-center flex-shrink-0 mt-1">
                <span className="material-symbols-outlined text-[16px]">person</span>
              </div>
            )}
            <div
              className={`rounded-2xl px-4 py-3 max-w-[70%] ${
                msg.sender_type === "customer"
                  ? "bg-surface-container-lowest border border-outline-variant/30 rounded-tl-sm"
                  : msg.sender_type === "system"
                  ? "bg-tertiary text-on-tertiary rounded-tr-sm"
                  : "bg-primary text-on-primary rounded-tr-sm"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-[11px] font-semibold ${
                  msg.sender_type === "customer" ? "text-on-surface-variant" : "opacity-80"
                }`}>
                  {msg.sender_name}
                </span>
                <span className={`text-[10px] ${
                  msg.sender_type === "customer" ? "text-on-surface-variant/60" : "opacity-60"
                }`}>
                  {formatTime(msg.created_at)}
                </span>
              </div>
              <p className="text-[14px]">{msg.content}</p>
            </div>
            {msg.sender_type !== "customer" && (
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${
                msg.sender_type === "system" ? "bg-tertiary/10 text-tertiary" : "bg-primary/10 text-primary"
              }`}>
                <span className="material-symbols-outlined text-[16px]">
                  {msg.sender_type === "system" ? "shield_person" : "support_agent"}
                </span>
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      {conversation?.status === "open" && (
        <div className="pt-4 border-t border-outline-variant/30">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Balas sebagai Admin Platform..."
              className="flex-1 px-5 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-sm focus:outline-none focus:ring-2 focus:ring-tertiary transition-all"
            />
            <button
              onClick={handleSend}
              disabled={!inputValue.trim() || sending}
              className="w-11 h-11 rounded-xl bg-tertiary text-on-tertiary flex items-center justify-center hover:opacity-90 transition-all disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[20px]">send</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
