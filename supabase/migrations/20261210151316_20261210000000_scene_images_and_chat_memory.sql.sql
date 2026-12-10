/*
# Scene images and chat memory

1. Plain-English explanation
- Adds image generation to chats: each generated scene illustration is saved in
  `chat_images` and linked to the chat and (optionally) to the exact message it
  illustrates. The chat page reads images by chat and shows them attached to
  their message.
- Adds a per-conversation "Memory Mode": memorable facts, universe rules,
  characters and important events stored in `chat_memories`. Facts can be added
  or edited manually or extracted by AI. They are injected into the AI prompt so
  the story stays coherent.

2. New tables
- `chat_images`
  - `id` (uuid, primary key)
  - `chat_id` (uuid, not null) → chats.id, cascade delete
  - `user_id` (uuid, not null, default auth.uid()) → auth.users.id, cascade
  - `message_id` (uuid, nullable) → chat_messages.id, cascade delete
  - `style` (text, not null) — visual style used ("original", "anime", "manga", "digital", "cinematic")
  - `image_url` (text, not null) — data URL or hosted URL of the generated image
  - `caption` (text, nullable) — short description of the scene
  - `created_at` (timestamptz, default now())
  - Index on `(chat_id, created_at)` for listing images per chat.
  - Index on `(message_id)` for lookup by message.

- `chat_memories`
  - `id` (uuid, primary key)
  - `chat_id` (uuid, not null) → chats.id, cascade delete
  - `user_id` (uuid, not null, default auth.uid()) → auth.users.id, cascade
  - `content` (text, not null) — the fact/rule/character/event text
  - `category` (text, not null, default 'fato') — "fato" | "regra" | "personagem" | "evento"
  - `source` (text, not null, default 'manual') — "manual" | "ia"
  - `created_at` (timestamptz, default now())
  - Index on `(chat_id, created_at)`.

3. Security
- RLS enabled on both tables, owner-scoped: `auth.uid() = user_id`.
- Insert policies require the chat to belong to the user (via chats.user_id).
- Grants: SELECT/INSERT/UPDATE/DELETE on both tables TO authenticated;
  SELECT/INSERT/UPDATE/DELETE TO service_role (server code reads/writes them).
- `user_id` defaults to `auth.uid()` so client inserts that omit it still pass
  the WITH CHECK.

4. Notes
- Both tables cascade on chat delete, so removing a conversation cleans up its
  images and memories.
- No existing table or column was altered or dropped.
*/

CREATE TABLE IF NOT EXISTS public.chat_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  message_id uuid REFERENCES public.chat_messages(id) ON DELETE CASCADE,
  style text NOT NULL,
  image_url text NOT NULL,
  caption text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_images_chat_created_idx ON public.chat_images (chat_id, created_at);
CREATE INDEX IF NOT EXISTS chat_images_message_idx ON public.chat_images (message_id);

CREATE TABLE IF NOT EXISTS public.chat_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL,
  category text NOT NULL DEFAULT 'fato',
  source text NOT NULL DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_memories_chat_created_idx ON public.chat_memories (chat_id, created_at);

ALTER TABLE public.chat_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_memories ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_images TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_memories TO authenticated, service_role;

DROP POLICY IF EXISTS "select_own_chat_images" ON public.chat_images;
CREATE POLICY "select_own_chat_images" ON public.chat_images
FOR SELECT TO authenticated, service_role
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_chat_images" ON public.chat_images;
CREATE POLICY "insert_own_chat_images" ON public.chat_images
FOR INSERT TO authenticated, service_role
WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.chats c WHERE c.id = chat_id AND c.user_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_chat_images" ON public.chat_images;
CREATE POLICY "update_own_chat_images" ON public.chat_images
FOR UPDATE TO authenticated, service_role
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_chat_images" ON public.chat_images;
CREATE POLICY "delete_own_chat_images" ON public.chat_images
FOR DELETE TO authenticated, service_role
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_chat_memories" ON public.chat_memories;
CREATE POLICY "select_own_chat_memories" ON public.chat_memories
FOR SELECT TO authenticated, service_role
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_chat_memories" ON public.chat_memories
;
CREATE POLICY "insert_own_chat_memories" ON public.chat_memories
FOR INSERT TO authenticated, service_role
WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.chats c WHERE c.id = chat_id AND c.user_id = auth.uid()));

DROP POLICY IF EXISTS "update_own_chat_memories" ON public.chat_memories;
CREATE POLICY "update_own_chat_memories" ON public.chat_memories
FOR UPDATE TO authenticated, service_role
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_chat_memories" ON public.chat_memories;
CREATE POLICY "delete_own_chat_memories" ON public.chat_memories
FOR DELETE TO authenticated, service_role
USING (auth.uid() = user_id);
