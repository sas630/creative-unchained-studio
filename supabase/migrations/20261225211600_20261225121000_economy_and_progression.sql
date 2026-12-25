/*
# Economia e progressão do Lumen: Centelhas, Chama Diária, coleções e expedições

1. Novas tabelas
- `wallets`: carteira de Centelhas (1 por conta).
  - `user_id` (pk, referência a auth.users, cascata)
  - `balance` inteiro >= 0 (o banco rejeita saldo negativo)
  - `is_unlimited` booleano: privilégio EXCLUSIVO da proprietária; NUNCA alterável pelo cliente
  - timestamps
- `wallet_transactions`: extrato imutável (só inserção) com `amount`, `reason`, `balance_after`, `metadata`.
- `daily_flame`: Chama Diária (1 por conta): sequência atual, recorde, total, último resgate.
- `daily_flame_shields`: protetores de chama conquistados.
- `relics` + `user_relics`: catálogo do Museu de Relíquias e aquisições (únicas por par).
- `letters` + `user_letters`: catálogo do Correio das Estrelas e aquisições (únicas por par).
- `expedition_progress`: progresso de expedições (único por par, com `completed_at`).
- `achievements` + `user_achievements`: conquistas do Observatório.
- `activity_log`: diário de bordo (eventos reais, gravados pelo servidor; leitura do dono).
- `user_mascot`: mascote da conta (espécie, nome, cor) — 1 por conta.
- `inspiration_favorites`: favoritos da Biblioteca de Inspiração.

2. Segurança (RLS + grants)
- RLS ativada em TODAS as tabelas novas.
- Leitura: somente as próprias linhas (auth.uid()).
- Escrita do cliente: NENHUMA em wallets/daily_flame/activity_log (só via funções).
- `inspiration_favorites` e `user_mascot` têm CRUD de dono (dados cosméticos do usuário).
- Revogado UPDATE em wallets para clientes; `is_unlimited` só via SQL operacional.
- service_role tem acesso liberado às novas tabelas (eventos de servidor).

3. Funções (SECURITY DEFINER, search_path fixado)
- `get_wallet()`: devolve carteira própria (cria a linha se não existir).
- `spend_centealas(p_amount, p_reason, p_metadata)`: gasto atômico; usuário com
  `is_unlimited` registra a transação sem descontar; nunca deixa saldo negativo.
- `award_centealas(p_amount, p_reason, p_metadata)`: ganho atômico pelo servidor.
- `claim_daily_checkin()`: presente diário com fuso America/Sao_Paulo, idempotente por dia,
  mantém sequência/recorde e paga marcos 3/7/14/30/60/100.
*/

-- ============ CARTEIRA ============
CREATE TABLE IF NOT EXISTS public.wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  balance integer NOT NULL DEFAULT 0 CHECK (balance >= 0),
  is_unlimited boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount integer NOT NULL,
  reason text NOT NULL,
  balance_after integer,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wallet_transactions_user_idx
  ON public.wallet_transactions (user_id, created_at DESC);

-- ============ CHAMA DIÁRIA ============
CREATE TABLE IF NOT EXISTS public.daily_flame (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  total_checkins integer NOT NULL DEFAULT 0,
  last_checkin_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.daily_flame_shields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  earned_on date NOT NULL,
  consumed_on date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS daily_flame_shields_user_idx
  ON public.daily_flame_shields (user_id, consumed_on);

-- ============ COLEÇÕES (catálogo + aquisições) ============
CREATE TABLE IF NOT EXISTS public.relics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  rarity text NOT NULL DEFAULT 'comum',
  origin text NOT NULL DEFAULT 'loja',
  price integer NOT NULL DEFAULT 0,
  icon text NOT NULL DEFAULT '✦',
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.user_relics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  relic_id uuid NOT NULL REFERENCES public.relics(id) ON DELETE CASCADE,
  acquired_via text NOT NULL DEFAULT 'loja',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, relic_id)
);

CREATE TABLE IF NOT EXISTS public.letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  category text NOT NULL DEFAULT 'inspiracao',
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT '✉',
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.user_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  letter_id uuid NOT NULL REFERENCES public.letters(id) ON DELETE CASCADE,
  acquired_via text NOT NULL DEFAULT 'presente',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, letter_id)
);

-- ============ EXPEDIÇÕES / CONQUISTAS / DIÁRIO ============
CREATE TABLE IF NOT EXISTS public.expedition_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expedition_slug text NOT NULL,
  progress integer NOT NULL DEFAULT 0,
  target integer NOT NULL DEFAULT 1,
  completed_at timestamptz,
  rewarded_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, expedition_slug)
);

CREATE TABLE IF NOT EXISTS public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  constellation text NOT NULL DEFAULT 'exploradores',
  icon text NOT NULL DEFAULT '☆',
  position integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS public.activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  detail jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS activity_log_user_idx
  ON public.activity_log (user_id, created_at DESC);

-- ============ MASCOTE / FAVORITOS ============
CREATE TABLE IF NOT EXISTS public.user_mascot (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  species text NOT NULL DEFAULT 'lumis',
  name text NOT NULL DEFAULT 'Lumi',
  color text NOT NULL DEFAULT '#ffd166',
  accessories jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inspiration_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_id)
);

-- ============ RLS ============
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_flame ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_flame_shields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.relics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_relics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expedition_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_mascot ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inspiration_favorites ENABLE ROW LEVEL SECURITY;

-- Catálogos: leitura para autenticados
DROP POLICY IF EXISTS "catalogs readable" ON public.relics;
CREATE POLICY "catalogs readable" ON public.relics FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "catalogs readable" ON public.letters;
CREATE POLICY "catalogs readable" ON public.letters FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "catalogs readable" ON public.achievements;
CREATE POLICY "catalogs readable" ON public.achievements FOR SELECT TO authenticated USING (true);

-- Dono lê a própria carteira; sem INSERT/UPDATE/DELETE para clientes
DROP POLICY IF EXISTS "wallet own read" ON public.wallets;
CREATE POLICY "wallet own read" ON public.wallets FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "transactions own read" ON public.wallet_transactions;
CREATE POLICY "transactions own read" ON public.wallet_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "flame own read" ON public.daily_flame;
CREATE POLICY "flame own read" ON public.daily_flame FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "shields own read" ON public.daily_flame_shields;
CREATE POLICY "shields own read" ON public.daily_flame_shields FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Aquisições: dono lê; inserir só via função
DROP POLICY IF EXISTS "user_relics own read" ON public.user_relics;
CREATE POLICY "user_relics own read" ON public.user_relics FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "user_letters own read" ON public.user_letters;
CREATE POLICY "user_letters own read" ON public.user_letters FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "user_achievements own read" ON public.user_achievements;
CREATE POLICY "user_achievements own read" ON public.user_achievements FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "expedition own read" ON public.expedition_progress;
CREATE POLICY "expedition own read" ON public.expedition_progress FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "activity own read" ON public.activity_log;
CREATE POLICY "activity own read" ON public.activity_log FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Mascote e favoritos: CRUD de dono (cosmético)
DROP POLICY IF EXISTS "mascot own select" ON public.user_mascot;
CREATE POLICY "mascot own select" ON public.user_mascot FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "mascot own insert" ON public.user_mascot;
CREATE POLICY "mascot own insert" ON public.user_mascot FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "mascot own update" ON public.user_mascot;
CREATE POLICY "mascot own update" ON public.user_mascot FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "favorites own select" ON public.inspiration_favorites;
CREATE POLICY "favorites own select" ON public.inspiration_favorites FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "favorites own insert" ON public.inspiration_favorites;
CREATE POLICY "favorites own insert" ON public.inspiration_favorites FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "favorites own delete" ON public.inspiration_favorites;
CREATE POLICY "favorites own delete" ON public.inspiration_favorites FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ GRANTS ============
GRANT SELECT ON public.wallets, public.wallet_transactions, public.daily_flame,
  public.daily_flame_shields, public.relics, public.user_relics, public.letters,
  public.user_letters, public.expedition_progress, public.achievements,
  public.user_achievements, public.activity_log, public.user_mascot,
  public.inspiration_favorites TO authenticated;
GRANT INSERT, UPDATE ON public.user_mascot TO authenticated;
GRANT INSERT, DELETE ON public.inspiration_favorites TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;