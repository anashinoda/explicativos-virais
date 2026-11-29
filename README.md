# 🎬 Explicativos Virais (`@koisasdavidah7`)

> Repositório oficial de produção de **vídeos explicativos verticais 9:16 (1080×1920)** com animação vetorial em Canvas 2D, locução neural PT-BR, legendas dinâmicas com pontuação completa, efeitos sonoros sintetizados e exportação automática para MP4.

---

## 📺 Episódios Produzidos

| # | Episódio | Duração | Arquivos Prontos |
|---|---|---|---|
| **01** | **Como o Cartão de Crédito Lucra Bilhões Com Quem Paga o Mínimo** | `1:21` | [MP4 (1080×1920)](./episodios/01-cartao-de-credito/cartao-de-credito-explicado.mp4) · [Player HTML](./episodios/01-cartao-de-credito/cartao-credito-explicado.html) · [Roteiro, Legenda & Hashtags](./episodios/01-cartao-de-credito/roteiro-e-legenda.md) |
| **02** | **O Que Muda no Pix Contra Golpes (Novas Regras do Banco Central)** | `1:18` | [MP4 (1080×1920)](./episodios/02-pix-contra-golpes/pix-contra-golpes-explicado.mp4) · [Player HTML](./episodios/02-pix-contra-golpes/pix-contra-golpes-explicado.html) · [Roteiro, Legenda & Hashtags](./episodios/02-pix-contra-golpes/roteiro-e-legenda.md) |
| **03** | **Como o Ar-Condicionado Inverter Economiza Até 40% na Conta de Luz** | `1:24` | [MP4 (1080×1920)](./episodios/03-ar-condicionado-inverter/ar-condicionado-inverter-explicado.mp4) · [Player HTML](./episodios/03-ar-condicionado-inverter/ar-condicionado-inverter-explicado.html) · [Roteiro, Legenda & Hashtags](./episodios/03-ar-condicionado-inverter/roteiro-e-legenda.md) |
| **04** | **A Empresa de Luz Pode Desligar Sua Placa Solar? (ANEEL · CP 044/2026)** | `1:25` | [MP4 (1080×1920)](./episodios/04-desligar-placa-solar/desligar-placa-solar-explicado.mp4) · [Player HTML](./episodios/04-desligar-placa-solar/desligar-placa-solar-explicado.html) · [Roteiro, Legenda & Hashtags](./episodios/04-desligar-placa-solar/roteiro-e-legenda.md) |

👉 Veja os próximos 5 temas validados na gringa em **[IDEIAS-VIRAIS.md](./IDEIAS-VIRAIS.md)**.

---

## 🗂️ Estrutura do Repositório

```text
explicativos-virais/
├── episodios/
│   └── 01-cartao-de-credito/
│       ├── cartao-de-credito-explicado.mp4   # Vídeo final pronto (1080x1920 · 30fps · H.264 + AAC)
│       ├── cartao-credito-explicado.html     # Player interativo 9:16 com áudio + SFX + legendas
│       ├── voz.mp3                           # Locução neural PT-BR (pt-BR-AntonioNeural)
│       ├── words.json                        # Timestamps palavra por palavra com pontuação
│       └── roteiro-e-legenda.md              # Fact-checking, roteiro 5 atos, títulos e hashtags
├── skills/
│   ├── daily-explainer-topics/               # Skill de pesquisa, roteiro (1:05+) e Canvas 9:16
│   └── video-anuncio-marca/                  # Skill de anúncios/Reels (Motion, UGC e Híbrido)
├── .claude/skills/                           # Cópia sincronizada para Claude Code
├── .agents/skills/                           # Cópia sincronizada para Agent Protocol
├── scripts/
│   ├── generate_voice_punctuated.py          # Gera voz PT-BR (edge-tts) + words.json pontuado
│   └── render_html_to_mp4.mjs                # Renderiza qualquer episódio HTML para MP4 1080x1920
├── IDEIAS-VIRAIS.md                          # Backlog de temas virais da gringa
├── install-skills.sh                         # Instala as skills localmente no Claude Code
└── CLAUDE.md                                 # Regras e padrões do projeto
```

---

## 🚀 Como Produzir Novos Episódios

### 1. Instalar as skills no Claude Code
```bash
./install-skills.sh
```

### 2. Gerar voz PT-BR com pontuação preservada nas legendas
```bash
pip install edge-tts
python3 scripts/generate_voice_punctuated.py \
  --text-file roteiro.txt \
  --out-dir episodios/02-supermercado \
  --voice antonio \
  --rate "+12%"
```

### 3. Renderizar qualquer episódio HTML em MP4 Full HD (1080×1920 · 30fps)
```bash
node scripts/render_html_to_mp4.mjs \
  --html episodios/01-cartao-de-credito/cartao-credito-explicado.html \
  --out episodios/01-cartao-de-credito/cartao-de-credito-explicado.mp4 \
  --workers 4
```
*(Requer Node.js 22+, Google Chrome/Chromium e `ffmpeg` no PATH — ou passe `--ffmpeg /caminho/ffmpeg`.)*
