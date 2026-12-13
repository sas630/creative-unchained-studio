-- Reconfirma a tabela chat_memories no catálogo da API de dados (force reload do PostgREST).
COMMENT ON TABLE public.chat_memories IS 'Memórias do Modo Memória por conversa (fatos, regras e eventos).';

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_memories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_memories TO service_role;

NOTIFY pgrst, 'reload schema';
