-- Migration 032: Separate merchant-to-platform support from storefront customer chat.

CREATE TABLE IF NOT EXISTS public.support_conversation (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL UNIQUE REFERENCES public.tenant(id) ON DELETE CASCADE,
  status      text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS support_conversation_status_idx
  ON public.support_conversation (status, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.support_message (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id         uuid NOT NULL REFERENCES public.support_conversation(id) ON DELETE CASCADE,
  sender_type             text NOT NULL CHECK (sender_type IN ('merchant', 'superadmin')),
  sender_name             text NOT NULL DEFAULT '',
  content                 text NOT NULL DEFAULT '',
  source_chat_message_id  uuid UNIQUE,
  created_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS support_message_conversation_idx
  ON public.support_message (conversation_id, created_at ASC);

ALTER TABLE public.support_conversation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_message ENABLE ROW LEVEL SECURITY;

-- Move support conversations that were previously written into customer chat.
INSERT INTO public.support_conversation (tenant_id, status, created_at, updated_at)
SELECT DISTINCT ON (conversation.tenant_id)
  conversation.tenant_id,
  conversation.status,
  conversation.created_at,
  conversation.updated_at
FROM public.chat_conversation conversation
WHERE EXISTS (
  SELECT 1
  FROM public.chat_message message
  WHERE message.conversation_id = conversation.id
    AND message.sender_type = 'system'
)
AND NOT EXISTS (
  SELECT 1
  FROM public.chat_message message
  WHERE message.conversation_id = conversation.id
    AND message.sender_type = 'customer'
)
AND NOT EXISTS (
  SELECT 1
  FROM public.support_conversation existing_support
  WHERE existing_support.tenant_id = conversation.tenant_id
)
ORDER BY conversation.tenant_id, conversation.updated_at DESC
ON CONFLICT DO NOTHING;

INSERT INTO public.support_message (
  conversation_id,
  sender_type,
  sender_name,
  content,
  source_chat_message_id,
  created_at
)
SELECT
  support.id,
  CASE WHEN message.sender_type = 'system' THEN 'superadmin' ELSE 'merchant' END,
  message.sender_name,
  message.content,
  message.id,
  message.created_at
FROM public.chat_message message
JOIN public.chat_conversation conversation ON conversation.id = message.conversation_id
JOIN public.support_conversation support ON support.tenant_id = conversation.tenant_id
WHERE EXISTS (
  SELECT 1
  FROM public.chat_message platform_message
  WHERE platform_message.conversation_id = conversation.id
    AND platform_message.sender_type = 'system'
)
AND NOT EXISTS (
  SELECT 1
  FROM public.chat_message customer_message
  WHERE customer_message.conversation_id = conversation.id
    AND customer_message.sender_type = 'customer'
)
ON CONFLICT (source_chat_message_id) DO NOTHING;

DELETE FROM public.chat_conversation conversation
WHERE EXISTS (
  SELECT 1
  FROM public.chat_message message
  WHERE message.conversation_id = conversation.id
    AND message.sender_type = 'system'
)
AND NOT EXISTS (
  SELECT 1
  FROM public.chat_message message
  WHERE message.conversation_id = conversation.id
    AND message.sender_type = 'customer'
);
