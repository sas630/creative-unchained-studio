-- Sincronização aditiva: colunas usadas pelo código que faltavam neste banco.
-- Nada é removido nem renomeado.

-- Lixeira de conversas (chat-trash.ts)
ALTER TABLE public.chats
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- Versões alternativas de falas (swipes)
ALTER TABLE public.chat_messages
  ADD COLUMN IF NOT EXISTS alternatives jsonb;

-- Persona do usuário e configurações de IA local (Ollama)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS user_persona text,
  ADD COLUMN IF NOT EXISTS local_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS local_base_url text,
  ADD COLUMN IF NOT EXISTS local_model text,
  ADD COLUMN IF NOT EXISTS local_api_key text;

-- Índices para ordenação e listagem já usados pelo código
CREATE INDEX IF NOT EXISTS chat_messages_chat_created_idx
  ON public.chat_messages (chat_id, created_at, id);
CREATE INDEX IF NOT EXISTS chats_user_updated_idx
  ON public.chats (user_id, updated_at DESC);