/*
# Correção da extração de progresso nas expedições

1. Problema
- `claim_expedition` lia o progresso com `get_expeditions() ->> p_slug`, mas o
  valor é um OBJETO jsonb `{"progress": n, "target": m}` — o cast para integer
  falhava e TODA reivindicação de recompensa dava erro.

2. Correção
- Lê `get_expeditions() -> p_slug ->> 'progress'` (nível correto do objeto).

3. Segurança
- Sem mudanças de privilégios: mesmos REVOKE/GRANT anteriores.
*/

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
  prog := (public.get_expeditions() -> p_slug ->> 'progress')::integer;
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

REVOKE EXECUTE ON FUNCTION public.claim_expedition(text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_expedition(text, integer, integer) TO authenticated;