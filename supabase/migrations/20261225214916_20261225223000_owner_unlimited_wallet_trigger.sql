/*
# Ativação segura da carteira ilimitada da proprietária

1. Mecanismo
- Trigger na criação de contas (auth.users): quando o e-mail da nova conta for
  exatamente orisas557@gmail.com (comparado em minúsculas), a carteira dessa
  conta nasce com is_unlimited = true.
- O privilégio é definido SOMENTE no servidor, no ato do cadastro — nunca por
  requisição do navegador. Nenhuma outra conta é afetada.

2. Propriedades
- Idempotente: se a carteira já existir, apenas marca is_unlimited.
- Persistente: a flag vive na linha da carteira; sobrevive a sair/entrar.
- Auditoria: a função registra no diário (activity_log) a ativação.
- Reversível: um UPDATE is_unlimited=false no servidor desliga.

3. Segurança
- SECURITY DEFINER com search_path fixo (necessário para ler auth.users).
- EXECUTE revogado de PUBLIC/anon: trigger não é chamável por clientes.
- Contas com outros e-mails NUNCA recebem o privilégio.
*/

CREATE OR REPLACE FUNCTION public.grant_owner_wallet_on_signup()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF lower(COALESCE(NEW.email, '')) = 'orisas557@gmail.com' THEN
    INSERT INTO public.wallets (user_id, is_unlimited)
    VALUES (NEW.id, true)
    ON CONFLICT (user_id) DO UPDATE SET is_unlimited = true, updated_at = now();
    INSERT INTO public.activity_log (user_id, event_type, detail)
    VALUES (NEW.id, 'carteira_proprietaria', jsonb_build_object('ativada_em', now()));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS owner_wallet_signup ON auth.users;
CREATE TRIGGER owner_wallet_signup
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.grant_owner_wallet_on_signup();

REVOKE EXECUTE ON FUNCTION public.grant_owner_wallet_on_signup() FROM PUBLIC, anon;