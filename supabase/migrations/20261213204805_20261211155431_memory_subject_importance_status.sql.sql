/*
# Memory Mode: subject, importance, status and new categories

1. Plain-English explanation
- Extends the per-conversation "Memory Mode" (chat_memories) so memories carry a
  short subject/title, an importance level, and a status (active or archived),
  matching the AI extraction contract {"category","subject","detail","importance"}.
- Two new categories are recognized: "cenario" (scene/setting) and "fala"
  (memorable line), alongside fato/regra/personagem/evento.
- Existing memories keep working: content stays the canonical text, and every
  new column has a default or is nullable, so old rows remain valid.

2. Modified tables
- `chat_memories`:
  - `subject` (text, nullable) — short title of the fact (e.g. "Magia de fogo na cidade").
  - `detail` (text, nullable) — full description; for AI-extracted rows this holds the detail text.
  - `importance` (text, not null, default 'media') — "alta" | "media" | "baixa".
  - `status` (text, not null, default 'ativo') — "ativo" | "arquivado"; archived rows leave the prompt.
  - `updated_at` (timestamptz, not null, default now()) — refreshed when a memory is edited.
- Index on `(chat_id, status)` for listing active memories per chat.

3. Security
- No policy change: the four owner-scoped RLS policies and the grants from the
  original migration already cover SELECT/INSERT/UPDATE/DELETE for the new
  columns (table-level grants).

4. Notes
- Additive only: nothing is dropped or altered in type; safe to re-run.
*/

ALTER TABLE public.chat_memories ADD COLUMN IF NOT EXISTS subject text;
ALTER TABLE public.chat_memories ADD COLUMN IF NOT EXISTS detail text;
ALTER TABLE public.chat_memories ADD COLUMN IF NOT EXISTS importance text NOT NULL DEFAULT 'media';
ALTER TABLE public.chat_memories ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ativo';
ALTER TABLE public.chat_memories ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS chat_memories_chat_status_idx ON public.chat_memories (chat_id, status);
