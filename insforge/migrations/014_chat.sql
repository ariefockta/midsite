-- Migration 014: Live Chat system
-- Tables for customer-merchant real-time chat via polling.

----------------------------------------------------------------
-- CHAT_CONVERSATION
----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.chat_conversation (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES public.tenant(id) ON DELETE CASCADE,
  customer_name   text NOT NULL DEFAULT '',
  customer_email  text NOT NULL DEFAULT '',
  status          text NOT NULL DEFAULT 'open'
                    CHECK (status IN ('open', 'closed')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_conversation_tenant_status_idx
  ON public.chat_conversation (tenant_id, status, created_at DESC);

----------------------------------------------------------------
-- CHAT_MESSAGE
----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.chat_message (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id   uuid NOT NULL REFERENCES public.chat_conversation(id) ON DELETE CASCADE,
  sender_type       text NOT NULL DEFAULT 'customer'
                      CHECK (sender_type IN ('customer', 'merchant', 'system')),
  sender_name       text NOT NULL DEFAULT '',
  content           text NOT NULL DEFAULT '',
  created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_message_conversation_idx
  ON public.chat_message (conversation_id, created_at ASC);

----------------------------------------------------------------
-- RLS
----------------------------------------------------------------
ALTER TABLE public.chat_conversation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_message      ENABLE ROW LEVEL SECURITY;

-- Anon: SELECT on chat_conversation
DROP POLICY IF EXISTS chat_conversation_anon_select ON public.chat_conversation;
CREATE POLICY chat_conversation_anon_select ON public.chat_conversation
  FOR SELECT TO anon
  USING (true);

-- Anon: INSERT on chat_conversation
DROP POLICY IF EXISTS chat_conversation_anon_insert ON public.chat_conversation;
CREATE POLICY chat_conversation_anon_insert ON public.chat_conversation
  FOR INSERT TO anon
  WITH CHECK (true);

-- Anon: UPDATE on chat_conversation (to close conversations)
DROP POLICY IF EXISTS chat_conversation_anon_update ON public.chat_conversation;
CREATE POLICY chat_conversation_anon_update ON public.chat_conversation
  FOR UPDATE TO anon
  USING (true)
  WITH CHECK (true);

-- Anon: SELECT on chat_message
DROP POLICY IF EXISTS chat_message_anon_select ON public.chat_message;
CREATE POLICY chat_message_anon_select ON public.chat_message
  FOR SELECT TO anon
  USING (true);

-- Anon: INSERT on chat_message
DROP POLICY IF EXISTS chat_message_anon_insert ON public.chat_message;
CREATE POLICY chat_message_anon_insert ON public.chat_message
  FOR INSERT TO anon
  WITH CHECK (true);
