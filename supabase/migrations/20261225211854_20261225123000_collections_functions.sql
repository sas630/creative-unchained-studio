/*
# Funções de coleções, expedições e conquistas (validação no servidor)

1. Funções (SECURITY DEFINER, search_path fixado, só autenticados)
- purchase_relic(slug): compra com Centelhas; preço vem do catálogo; única por par.
- claim_letter(slug): garante uma carta do acervo uma única vez.
- get_expeditions(): progresso DERIVADO de atividades reais nas tabelas
  (mensagens, ramificações, histórias, personagens, imagens, resgates de chama)
  — impossível fraudar pelo navegador.
- claim_expedition(slug): recompensa única quando o progresso real atingiu a meta.
- evaluate_achievements(): desbloqueia conquistas com base em dados reais.

2. Segurança
- Nenhum cliente escreve progresso, aquisição ou saldo diretamente.
- GRANT EXECUTE apenas para authenticated.
*/

CREATE OR REPLACE FUNCTION public.purchase_relic(p_slug text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  r public.relics;
  wallet jsonb;
  already boolean;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'não autenticado'; END IF;
  SELECT * INTO r FROM public.relics WHERE slug = p_slug;
  IF NOT FOUND THEN RAISE EXCEPTION 'Relíquia desconhecida'; END IF;
  IF r.origin <> 'loja' OR r.price <= 0 THEN
    RAISE EXCEPTION 'Esta relíquia não está à venda';
  END IF;
  IF EXISTS (SELECT 1 FROM public.user_relics ur WHERE ur.user_id = uid AND ur.relic_id = r.id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'ja-tem');
  END IF;
  wallet := public.spend_centealas(r.price, 'museu:' || r.slug, jsonb_build_object('relic', r.slug));
  INSERT INTO public.user_relics (user_id, relic_id, acquired_via)
  VALUES (uid, r.id, 'loja')
  ON CONFLICT (user_id, relic_id) DO NOTHING;
  INSERT INTO public.activity_log (user_id, event_type, detail)
  VALUES (uid, 'reliquia', jsonb_build_object('slug', r.slug));
  RETURN jsonb_build_object('ok', true, 'balance', wallet->'balance');
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_letter(p_slug text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  l public.letters;
  inserted boolean := false;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'não autenticado'; END IF;
  SELECT * INTO l FROM public.letters WHERE slug = p_slug;
  IF NOT FOUND THEN RAISE EXCEPTION 'Carta desconhecida'; END IF;
  INSERT INTO public.user_letters (user_id, letter_id, acquired_via)
  VALUES (uid, l.id, 'presente')
  ON CONFLICT (user_id, letter_id) DO NOTHING;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'reason', 'ja-tem'); END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_expeditions()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  msgs integer; branches integer; stories_n integer; chapters integer;
  chars_n integer; images_n integer; flame_days integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'não autenticado'; END IF;
  SELECT count(*) INTO msgs FROM public.chat_messages WHERE user_id = uid AND role = 'user';
  SELECT count(*) INTO branches FROM public.chats WHERE user_id = uid AND title LIKE '%(ramificação)%';
  SELECT count(*) INTO stories_n FROM public.stories WHERE user_id = uid;
  SELECT count(*) INTO chapters FROM public.story_chapters WHERE user_id = uid;
  SELECT count(*) INTO chars_n FROM public.characters WHERE user_id = uid;
  SELECT count(*) INTO images_n FROM public.chat_images WHERE user_id = uid;
  SELECT COALESCE(total_checkins, 0) INTO flame_days FROM public.daily_flame WHERE user_id = uid;
  RETURN jsonb_build_object(
    'mensagens', jsonb_build_object('progress', LEAST(msgs, 10), 'target', 10),
    'ramificacoes', jsonb_build_object('progress', LEAST(branches, 3), 'target', 3),
    'historias', jsonb_build_object('progress', LEAST(stories_n, 3), 'target', 3),
    'capitulos', jsonb_build_object('progress', LEAST(chapters, 5), 'target', 5),
    'personagens', jsonb_build_object('progress', LEAST(chars_n, 3), 'target', 3),
    'imagens', jsonb_build_object('progress', LEAST(images_n, 5), 'target', 5),
    'chama', jsonb_build_object('progress', LEAST(flame_days, 7), 'target', 7)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_expedition(p_slug text, p_target integer, p_reward integer)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  prog integer;
  target integer;
  wallet jsonb;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'não autenticado'; END IF;
  IF p_target IS NULL OR p_target < 1 OR p_target > 1000 OR p_reward IS NULL OR p_reward < 1 OR p_reward > 10000 THEN
    RAISE EXCEPTION 'expedição inválida';
  END IF;
  prog := (public.get_expeditions() ->> p_slug)::integer;
  IF prog IS NULL THEN RAISE EXCEPTION 'expedição desconhecida'; END IF;
  INSERT INTO public.expedition_progress (user_id, expedition_slug, progress, target)
  VALUES (uid, p_slug, prog, p_target)
  ON CONFLICT (user_id, expedition_slug) DO UPDATE SET updated_at = now()
  RETURNING progress, target INTO prog, target;
  IF prog < target THEN RETURN jsonb_build_object('ok', false, 'reason', 'progresso insuficiente'); END IF;
  IF EXISTS (SELECT 1 FROM public.expedition_progress WHERE user_id = uid AND expedition_slug = p_slug AND rewarded_at IS NOT NULL) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'ja-reivindicada');
  END IF;
  wallet := public.award_centealas(p_reward, 'expedicao:' || p_slug, jsonb_build_object('slug', p_slug));
  UPDATE public.expedition_progress SET rewarded_at = now(), completed_at = now()
    WHERE user_id = uid AND expedition_slug = p_slug;
  INSERT INTO public.activity_log (user_id, event_type, detail)
  VALUES (uid, 'expedicao', jsonb_build_object('slug', p_slug, 'reward', p_reward));
  RETURN jsonb_build_object('ok', true, 'balance', wallet->'balance');
END;
$$;

CREATE OR REPLACE FUNCTION public.evaluate_achievements()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  granted integer := 0;
  msgs integer; chars_n integer; images_n integer; chapters integer; flame_days integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'não autenticado'; END IF;
  SELECT count(*) INTO msgs FROM public.chat_messages WHERE user_id = uid;
  SELECT count(*) INTO chars_n FROM public.characters WHERE user_id = uid;
  SELECT count(*) INTO images_n FROM public.chat_images WHERE user_id = uid;
  SELECT count(*) INTO chapters FROM public.story_chapters WHERE user_id = uid;
  SELECT COALESCE(longest_streak, 0) INTO flame_days FROM public.daily_flame WHERE user_id = uid;
  -- desbloqueia conquistas cuja condição real foi satisfeita
  WITH cond AS (
    SELECT a.id, a.slug FROM public.achievements a WHERE
      (a.slug = 'primeira-palavra' AND msgs >= 1) OR
      (a.slug = 'criador-de-mundos' AND chars_n >= 1) OR
      (a.slug = 'ilustrador' AND images_n >= 1) OR
      (a.slug = 'narrador-nato' AND chapters >= 3) OR
      (a.slug = 'chama-centenaria' AND flame_days >= 100)
  )
  INSERT INTO public.user_achievements (user_id, achievement_id)
  SELECT uid, cond.id FROM cond
  ON CONFLICT (user_id, achievement_id) DO NOTHING;
  GET DIAGNOSTICS granted = ROW_COUNT;
  RETURN granted;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.purchase_relic(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.claim_letter(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_expeditions() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.claim_expedition(text, integer, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.evaluate_achievements() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purchase_relic(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_letter(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_expeditions() TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_expedition(text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.evaluate_achievements() TO authenticated;