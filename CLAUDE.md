# 🎬 Projeto `explicativos-virais`

Este é o repositório principal de produção dos vídeos explicativos verticais (`9:16`, `1080×1920`) do projeto.

## Padrões Obrigatórios (definidos pelo criador)
1. **Duração mínima:** 1:05 (65s a 85s · 230–290 palavras) em 5 atos cronometrados.
2. **Sem CTA genérico repetitivo:** não termine os vídeos com *"comente o que achou e siga para mais curiosidades"*. Feche sempre com uma frase final forte que arremata o raciocínio + assinatura visual discreta `@koisasdavidah7`.
3. **Pontuação rigorosa nas legendas:** sempre use `scripts/generate_voice_punctuated.py` para manter vírgulas, pontos, interrogações e dois-pontos em `words.json`, e quebre os blocos de legenda no fim das frases/vírgulas.
4. **Entrega pronta em MP4:** renderize cada episódio com `scripts/render_html_to_mp4.mjs` e salve em `episodios/<NN-slug>/` junto com `roteiro-e-legenda.md` (títulos, legendas e hashtags).
5. **Backlog:** consulte `IDEIAS-VIRAIS.md` para os próximos episódios validados na gringa.
6. **Zero texto vazando de cards, balões ou pílulas:** nunca desenhe texto fixo dentro de um card/balão/botão sem medir antes com `ctx.measureText(texto).width`. Use sempre uma função auxiliar `fitTxt()` (reduzindo a fonte automaticamente ou expandindo o balão) garantindo **margem interna mínima de 32px de cada lado** e conferindo os quadros-chave antes de renderizar o MP4.
