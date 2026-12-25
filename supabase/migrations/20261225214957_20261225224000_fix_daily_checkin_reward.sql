/*
# Correção do presente diário da Chama (pagava 0 Centelhas em dias comuns)

1. Problema
- Em `claim_daily_checkin`, a variável `reward` começa em 0. No ramo padrão do
  CASE usava-se COALESCE(reward, 3 + LEAST(new_streak, 6)) — como 0 não é NULL,
  o COALESCE devolvia 0 e o presente diário não pagava nada.

2. Correção
- Ramo padrão passa a calcular direto: dias múltiplos de 3 (sem marco) pagam 5;
  os demais pagam 3 + dia da sequência (máx. 9). Marcos 7/14/30/60/100 inalterados.
- Idempotência, fuso America/Sao_Paulo, sequência e recorde: sem mudanças.

3. Segurança
- Mesmos REVOKE/GRANT anteriores (só authenticated executa).
*/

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
  CASE new_streak
    WHEN 7 THEN reward := 30; milestone := 7;
    WHEN 14 THEN reward := 70; milestone := 14;
    WHEN 30 THEN reward := 160; milestone := 30;
    WHEN 60 THEN reward := 350; milestone := 60;
    WHEN 100 THEN reward := 700; milestone := 100;
    ELSE reward := CASE WHEN new_streak % 3 = 0 THEN 5 ELSE 3 + LEAST(new_streak, 6) END;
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

REVOKE EXECUTE ON FUNCTION public.claim_daily_checkin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_daily_checkin() TO authenticated;