/*
# Catálogos iniciais: Relíquias, Correspondências e Conquistas

Popula os catálogos estáticos descritos na missão. Idempotente por slug.
- Relíquias: 6 itens mágicos com raridades e preços.
- Correspondências: 12 cartas iniciais (categorias variadas) — conteúdo de
  inspiração escrito pelo Lumen, sem fingir ações de personagens.
- Conquistas: 8 conquistas ligadas às constelações do Observatório.
*/

INSERT INTO public.relics (slug, name, description, rarity, origin, price, icon, position) VALUES
  ('ampulheta', 'Ampulheta das Histórias', 'Guarda um instante da sua história favorita. Dizem que a areia dentro dela sussurra cenas esquecidas.', 'lendária', 'loja', 300, '⏳', 1),
  ('pena', 'Pena do Narrador', 'Escreve sozinha os primeiros parágrafos de um capítulo que ainda não existe.', 'rara', 'loja', 120, '🪶', 2),
  ('cristal', 'Cristal dos Ecos', 'Reproduz, em brilhos, a última fala marcante que você leu em voz alta.', 'rara', 'loja', 150, '🔮', 3),
  ('chave', 'Chave dos Mundos', 'Abre portinhas para cenários que só existem enquanto alguém imagina.', 'mitológica', 'conquista', 0, '🗝️', 4),
  ('lente', 'Lente Celestial', 'Aponte para o céu e veja as constelações do seu progresso com outros olhos.', 'épica', 'loja', 220, '🔭', 5),
  ('calice', 'Cálice da Aurora', 'Brinda o início de novos enredos. Encher duas vezes é sinal de boa sorte.', 'épica', 'loja', 240, '🏆', 6)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.letters (slug, category, title, body, icon, position) VALUES
  ('bem-vindo', 'comemorativas', 'Uma carta de boas-vindas', 'Que este céu seja seu. Escreva,Roleplay, sonhe — o Observatório registra cada passo.', '💌', 1),
  ('faísca-conflito', 'inspiracao', 'Faísca: um conflito à mesa', 'Dois aliados dividem o último pão e segredos diferentes. O que se diz primeiro?', '🔥', 2),
  ('faísca-reviravolta', 'inspiracao', 'Faísca: a reviravolta do mapa', 'O mapa estava certo — era o território que mentia.', '🌀', 3),
  ('carta-personagem', 'personagens', 'Perguntas para seu personagem', 'O que ele nunca contaria? O que faria com medo? Escreva as respostas na ficha.', '🎭', 4),
  ('carta-enredo', 'enredos', 'Trama em três desejos', 'Dê ao protagonista três desejos: um egoísta, um impossível, um perigoso.', '📜', 5),
  ('carta-universo', 'universos', 'Regras do seu mundo', 'Escolha três leis que ninguém pode quebrar — e alguém que quebra uma delas hoje.', '🌍', 6),
  ('carta-misterio', 'misterios', 'O bilhete sem autor', 'Alguém deixou um bilhete no seu cenário. Quem foi? Por que está mentindo?', '🕯️', 7),
  ('carta-romance', 'inspiracao', 'Tensão em três olhares', 'Dois personagens se encontram três vezes. Em qual delas a história muda?', '🌙', 8),
  ('carta-cenario', 'universos', 'Um lugar com memória', 'Descreva um lugar que lembra de quem partiu. O que ele devolve aos visitantes?', '🏛️', 9),
  ('carta-arquetipo', 'personagens', 'O guardião relutante', 'Arquétipo: alguém protege um segredo sem acreditar nele. Como convince?', '🛡️', 10),
  ('carta-segredo', 'misterios', 'O segredo barato', 'Um segredo está à venda por um preço ridículo. O custo real é outro.', '💎', 11),
  ('aniversario-lumen', 'comemorativas', 'Saudação das estrelas', 'Cada conversa é uma estrela acesa. Hoje, olhe para trás e conte as suas.', '✨', 12)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.achievements (slug, name, description, constellation, icon, position) VALUES
  ('primeira-palavra', 'Primeira Palavra', 'Enviou a primeira mensagem de uma nova era.', 'encontros', '✨', 1),
  ('narrador-nato', 'Narrador Nato', 'Continuou histórias no Editor com dedicação.', 'narradores', '📖', 2),
  ('criador-de-mundos', 'Criador de Mundos', 'Criou personagens próprios.', 'criadores', '🎨', 3),
  ('guardiao', 'Guardião da Memória', 'Mantém o Modo Memória ativo e alimentado.', 'guardioes', '🧠', 4),
  ('ilustrador', 'Ilustrador', 'Ilustrou cenas com imagens geradas.', 'ilustradores', '🖼️', 5),
  ('melodia', 'Alma Melódica', 'Explorou a Leiturinha e a leitura por voz.', 'melodias', '🎵', 6),
  ('explorador', 'Explorador', 'Conheceu a Comunidade e seus personagens.', 'exploradores', '🧭', 7),
  ('chama-centenaria', 'Chama Centenária', 'Atingiu 100 dias de Chama Diária.', 'encontros', '🔥', 8)
ON CONFLICT (slug) DO NOTHING;