/*
# Funções de servidor da economia: carteira e Chama Diária

1. Funções (SECURITY DEFINER, search_path fixado, execução só para autenticados)
- get_wallet(): lê/cria a carteira do próprio usuário.
- spend_centealas(amount, reason, metadata): gasto atômico com condição no WHERE
  (impossível saldo negativo); carteira ilimitada registra sem descontar.
- award_centealas(amount, reason, metadata): ganho atômico.
- claim_daily_checkin(): presente diário em America/Sao_Paulo, idempotente por dia;
  mantém sequência e recorde; paga marcos 3/7/14/30/60/100.

2. Segurança
- Nenhuma função permite ao cliente escolher saldo ou is_unlimited.
- REVOKE de EXECUTE para PUBLIC/anon; GRANT apenas para authenticated.
- A carteira da proprietária é ativada por SQL operacional (is_unlimited),
  jamais por requisição.
*/

CREATE OR REPLACE FUNCTION public.get_wallet()
RETURNS TABLE (balance integer, is_unlimited boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  w public.wallets;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'não autenticado';
  END IF;
  INSERT INTO public.wallets (user_id) VALUES (uid)
  ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO w FROM public.wallets WHERE user_id = uid;
  RETURN QUERY SELECT w.balance, w.is_unlimited;
END;
$$;

CREATE OR REPLACE FUNCTION public.spend_centealas(
  p_amount integer, p_reason text, p_metadata jsonb DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  w public.wallets;
  new_balance integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'não autenticado'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'valor inválido'; END IF;
  SELECT * INTO w FROM public.wallets WHERE user_id = uid FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.wallets (user_id) VALUES (uid) ON CONFLICT (user_id) DO NOTHING;
    SELECT * INTO w FROM public.wallets WHERE user_id = uid FOR UPDATE;
  END IF;
  IF w.is_unlimited THEN
    INSERT INTO public.wallet_transactions (user_id, amount, reason, balance_after, metadata)
    VALUES (uid, 0, p_reason, w.balance, p_metadata || jsonb_build_object('list_price', p_amount, 'unlimited', true));
    RETURN jsonb_build_object('balance', w.balance, 'unlimited', true);
  END IF;
  UPDATE public.wallets
    SET balance = balance - p_amount, updated_at = now()
    WHERE user_id = uid AND balance >= p_amount
    RETURNING balance INTO new_balance;
  IF NOT FOUND THEN RAISE EXCEPTION 'Centelhas insuficientes'; END IF;
  INSERT INTO public.wallet_transactions (user_id, amount, reason, balance_after, metadata)
  VALUES (uid, -p_amount, p_reason, new_balance, p_metadata);
  RETURN jsonb_build_object('balance', new_balance, 'unlimited', false);
END;
$$;

CREATE OR REPLACE FUNCTION public.award_centealas(
  p_amount integer, p_reason text, p_metadata jsonb DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  w public.wallets;
  new_balance integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'não autenticado'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'valor inválido'; END IF;
  INSERT INTO public.wallets (user_id) VALUES (uid) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO w FROM public.wallets WHERE user_id = uid FOR UPDATE;
  IF w.is_unlimited THEN
    INSERT INTO public.wallet_transactions (user_id, amount, reason, balance_after, metadata)
    VALUES (uid, 0, p_reason, w.balance, p_metadata || jsonb_build_object('earned', p_amount, 'unlimited', true));
    RETURN jsonb_build_object('balance', w.balance, 'unlimited', true);
  END IF;
  UPDATE public.wallets
    SET balance = balance + p_amount, updated_at = now()
    WHERE user_id = uid
    RETURNING balance INTO new_balance;
  INSERT INTO public.wallet_transactions (user_id, amount, reason, balance_after, metadata)
  VALUES (uid, p_amount, p_reason, new_balance, p_metadata);
  RETURN jsonb_build_object('balance', new_balance, 'unlimited', false);
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_daily_checkin()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  yesterday date := today - 1;
  f public.daily_flame;
  new_streak integer;
  reward integer := 0;
  milestone integer := NULL;
  wallet jsonb;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'não autenticado'; END IF;
  SELECT * INTO f FROM public.daily_flame WHERE user_id = uid;
  IF NOT FOUND THEN
    INSERT INTO public.daily_flame (user_id) VALUES (uid);
    SELECT * INTO f FROM public.daily_flame WHERE user_id = uid;
  END IF;
  IF f.last_checkin_date = today THEN
    -- já resgatou hoje: idempotente, sem erro
    RETURN jsonb_build_object('ok', true, 'already', true, 'reward', 0,
      'streak', f.current_streak, 'longest', f.longest_streak);
  END IF;
  new_streak := CASE WHEN f.last_checkin_date = yesterday THEN f.current_streak + 1 ELSE 1 END;
  UPDATE public.daily_flame
    SET current_streak = new_streak,
        longest_streak = GREATEST(f.longest_streak, new_streak),
        total_checkins = f.total_checkins + 1,
        last_checkin_date = today,
        updated_at = now()
    WHERE user_id = uid
    RETURNING * INTO f;
  IF new_streak % 3 = 0 THEN reward := 5; END IF;
  CASE new_streak
    WHEN 7 THEN reward := 30; milestone := 7;
    WHEN 14 THEN reward := 70; milestone := 14;
    WHEN 30 THEN reward := 160; milestone := 30;
    WHEN 60 THEN reward := 350; milestone := 60;
    WHEN 100 THEN reward := 700; milestone := 100;
    ELSE reward := COALESCE(reward, 3 + LEAST(new_streak, 6));
  END CASE;
  IF reward > 0 THEN
    wallet := public.award_centealas(reward,
      'chama_diaria:dia_' || new_streak,
      jsonb_build_object('streak', new_streak, 'milestone', milestone));
  END IF;
  INSERT INTO public.activity_log (user_id, event_type, detail)
  VALUES (uid, 'chama_diaria', jsonb_build_object('streak', new_streak, 'reward', reward));
  RETURN jsonb_build_object('ok', true, 'already', false, 'reward', reward,
    'milestone', milestone, 'streak', new_streak, 'longest', f.longest_streak,
    'balance', wallet->'balance');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_wallet() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.spend_centealas(integer, text, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.award_centealas(integer, text, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.claim_daily_checkin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_wallet() TO authenticated;
GRANT EXECUTE ON FUNCTION public.spend_centealas(integer, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_centealas(integer, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_daily_checkin() TO authenticated;