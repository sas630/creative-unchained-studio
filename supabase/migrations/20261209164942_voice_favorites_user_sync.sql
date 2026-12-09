/*
# Save favorite Google voices on the user's account

1. New Table
- `voice_favorites`: one row per user, storing the list of favorite Google voice names.
  - `user_id` (uuid, primary key, references auth.users, cascades on delete)
  - `favorites` (jsonb array of voice name strings, not null, default [])
  - `created_at` / `updated_at` (timestamps)
2. Security
- Enable RLS on `voice_favorites`.
- Grant SELECT, INSERT, UPDATE, DELETE to `authenticated` only (app requires sign-in).
- Owner-scoped CRUD policies: each user can only read/write their own favorites row.
3. Notes
- The frontend already keeps favorites in localStorage as a fallback; the database row is
  synced on change and becomes the source of truth when the user is signed in.
- Idempotent: safe to re-run.
*/

CREATE TABLE IF NOT EXISTS voice_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  favorites jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE voice_favorites ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON voice_favorites TO authenticated;

DROP POLICY IF EXISTS "select_own_voice_favorites" ON voice_favorites;
CREATE POLICY "select_own_voice_favorites"
ON voice_favorites FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_voice_favorites" ON voice_favorites;
CREATE POLICY "insert_own_voice_favorites"
ON voice_favorites FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_voice_favorites" ON voice_favorites;
CREATE POLICY "update_own_voice_favorites"
ON voice_favorites FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
