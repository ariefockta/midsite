"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_type: "customer" | "merchant" | "system";
  sender_name: string;
  content: string;
  created_at: string;
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [nameSubmitted, setNameSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch tenant_id on mount
  useEffect(() => {
    fetch("/api/tenant")
      .then((r) => r.json())
      .then((data) => {
        if (data.tenant_id) setTenantId(data.tenant_id);
        else setError("Chat belum tersedia untuk halaman ini.");
      })
      .catch(() => setError("Gagal memuat chat. Coba refresh halaman."));
  }, []);

  // Poll messages every 3s when conversation is active
  const pollMessages = useCallback(() => {
    if (!conversationId) return;
    fetch(`/api/chat?conversation_id=${conversationId}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setMessages(data);
      })
      .catch(() => {});
  }, [conversationId]);

  useEffect(() => {
    if (conversationId && open) {
      pollMessages();
      pollRef.current = setInterval(pollMessages, 3000);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [conversationId, open, pollMessages]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const text = inputValue.trim();
    if (!text || sending) return;

    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: conversationId || undefined,
          tenant_id: tenantId,
          customer_name: customerName,
          customer_email: "",
          sender_type: "customer",
          sender_name: customerName,
          content: text,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.detail || data?.error || "Chat gagal dikirim.");
        return;
      }

      const data = await res.json();
      if (data.conversation_id && !conversationId) {
        setConversationId(data.conversation_id);
      }
      setInputValue("");
      if (data.conversation_id) {
        const msgRes = await fetch(`/api/chat?conversation_id=${data.conversation_id}`);
        if (msgRes.ok) {
          const msgs = await msgRes.json();
          if (Array.isArray(msgs)) setMessages(msgs);
        }
      }
    } catch {
      setError("Chat gagal dikirim. Periksa koneksi dan coba lagi.");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* FAB */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-24 right-4 md:bottom-6 md:right-6 z-50 w-14 h-14 rounded-full bg-primary text-on-primary shadow-lg shadow-primary/30 hover:bg-primary-container transition-all hover:scale-105 flex items-center justify-center"
        aria-label="Chat support"
      >
        <span className="material-symbols-outlined text-[24px]">
          {open ? "close" : "chat"}
        </span>
      </button>

      {/* Chat panel */}
      {open && (
        <div
          className="fixed bottom-40 right-4 md:bottom-24 md:right-6 z-50 w-[360px] max-w-[calc(100vw-32px)] bg-surface-container-lowest rounded-2xl border border-outline-variant/30 shadow-2xl shadow-primary/10 overflow-hidden flex flex-col"
          style={{ height: "480px" }}
        >
          {/* Header */}
          <div className="bg-primary px-5 py-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-on-primary/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-on-primary text-[20px]">support_agent</span>
            </div>
            <div>
              <p className="text-[14px] font-semibold text-on-primary">Customer Support</p>
              <p className="text-[12px] text-on-primary/70">Biasanya membalas dalam 5 menit</p>
            </div>
          </div>

          {/* Messages area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-surface-container-low">
            {/* Welcome message */}
            <div className="flex gap-2">
              <div className="w-7 h-7 rounded-full bg-primary-container/20 flex items-center justify-center flex-shrink-0 mt-1">
                <span className="material-symbols-outlined text-primary text-[14px]">smart_toy</span>
              </div>
              <div className="bg-surface-container-lowest rounded-2xl rounded-tl-sm px-4 py-3 max-w-[80%] shadow-sm border border-outline-variant/20">
                <p className="text-[14px] text-on-surface">
                  Halo! 👋 Ada yang bisa kami bantu? Silakan tanyakan tentang produk, pesanan, atau pengiriman.
                </p>
              </div>
            </div>

            {/* Chat messages */}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2 ${msg.sender_type === "customer" ? "justify-end" : ""}`}
              >
                {msg.sender_type !== "customer" && (
                  <div className="w-7 h-7 rounded-full bg-primary-container/20 flex items-center justify-center flex-shrink-0 mt-1">
                    <span className="material-symbols-outlined text-primary text-[14px]">
                      {msg.sender_type === "system" ? "shield_person" : "support_agent"}
                    </span>
                  </div>
                )}
                <div
                  className={`rounded-2xl px-4 py-3 max-w-[80%] shadow-sm ${
                    msg.sender_type === "customer"
                      ? "bg-primary text-on-primary rounded-tr-sm"
                      : "bg-surface-container-lowest text-on-surface rounded-tl-sm border border-outline-variant/20"
                  }`}
                >
                  {msg.sender_type !== "customer" && (
                    <p className="text-[11px] font-semibold text-on-surface-variant mb-1">{msg.sender_name}</p>
                  )}
                  <p className="text-[14px]">{msg.content}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          <div className="p-3 border-t border-outline-variant/30 bg-surface-container-lowest">
            {error && (
              <div className="mb-2 rounded-xl border border-error/30 bg-error-container/20 px-3 py-2 text-[12px] text-on-error-container">
                {error}
              </div>
            )}
            {!nameSubmitted ? (
              <div className="space-y-2">
                <p className="text-[12px] text-on-surface-variant px-1">Masukkan nama Anda untuk mulai chat:</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nama Anda..."
                    className="flex-1 px-4 py-2.5 rounded-full border border-outline-variant bg-surface-container-low text-[14px] focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && customerName.trim()) {
                        setNameSubmitted(true);
                      }
                    }}
                  />
                  <button
                    onClick={() => { if (customerName.trim()) setNameSubmitted(true); }}
                    disabled={!customerName.trim()}
                    className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-primary-container transition-colors disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ketik pesan..."
                  className="flex-1 px-4 py-2.5 rounded-full border border-outline-variant bg-surface-container-low text-[14px] focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                />
                <button
                  onClick={handleSend}
                  disabled={!inputValue.trim() || sending}
                  className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-primary-container transition-colors disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
