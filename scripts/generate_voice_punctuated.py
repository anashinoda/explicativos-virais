#!/usr/bin/env python3
"""
generate_voice_punctuated.py — Gera locução neural PT-BR (Edge-TTS) + words.json
preservando 100% da pontuação original do roteiro (vírgulas, pontos, interrogações, dois-pontos).

Requisitos:
  pip install edge-tts

Uso:
  python3 scripts/generate_voice_punctuated.py \
    --text-file roteiro.txt \
    --out-dir episodios/02-supermercado \
    --voice antonio \
    --rate "+12%"
"""

import argparse
import asyncio
import base64
import json
import os
import re
import unicodedata


VOICES = {
    "antonio": "pt-BR-AntonioNeural",
    "francisca": "pt-BR-FranciscaNeural",
    "thalita": "pt-BR-ThalitaMultilingualNeural",
}


def norm(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", s)


async def generate(text: str, out_dir: str, voice_name: str, rate: str) -> None:
    import edge_tts

    os.makedirs(out_dir, exist_ok=True)
    mp3_path = os.path.join(out_dir, "voz.mp3")
    words_path = os.path.join(out_dir, "words.json")
    b64_path = os.path.join(out_dir, "voz.b64")

    script_tokens = text.split()
    comm = edge_tts.Communicate(text, voice_name, rate=rate, boundary="WordBoundary")
    raw_words = []

    with open(mp3_path, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                s = chunk["offset"] / 1e7
                d = chunk["duration"] / 1e7
                raw_words.append({"w": chunk["text"], "s": round(s, 3), "e": round(s + d, 3)})

    # Re-anexa a pontuação exata do roteiro nos timestamps do Edge-TTS
    aligned = []
    j = 0
    for tok in script_tokens:
        nt = norm(tok)
        matched = None
        for k in range(j, min(len(raw_words), j + 4)):
            if norm(raw_words[k]["w"]) == nt:
                matched = k
                break
        if matched is not None:
            aligned.append({"w": tok, "s": raw_words[matched]["s"], "e": raw_words[matched]["e"]})
            j = matched + 1
        elif j < len(raw_words):
            aligned.append({"w": tok, "s": raw_words[j]["s"], "e": raw_words[j]["e"]})
            j += 1
        else:
            prev_e = aligned[-1]["e"] if aligned else 0.0
            aligned.append({"w": tok, "s": prev_e, "e": round(prev_e + 0.25, 3)})

    with open(words_path, "w", encoding="utf-8") as jf:
        json.dump(aligned, jf, ensure_ascii=False, indent=2)

    b64 = base64.b64encode(open(mp3_path, "rb").read()).decode("ascii")
    with open(b64_path, "w", encoding="ascii") as bf:
        bf.write(b64)

    dur = aligned[-1]["e"] if aligned else 0.0
    print(f"[ok] Áudio:   {mp3_path} ({dur:.2f}s)")
    print(f"[ok] Words:   {words_path} ({len(aligned)} palavras com pontuação preservada)")
    print(f"[ok] Base64:  {b64_path}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Gera voz PT-BR e words.json com pontuação preservada.")
    parser.add_argument("--text-file", required=True, help="Arquivo .txt com o roteiro falado pontuado")
    parser.add_argument("--out-dir", required=True, help="Pasta de saída")
    parser.add_argument("--voice", default="antonio", help="antonio | francisca | thalita")
    parser.add_argument("--rate", default="+12%", help="Velocidade da fala (padrão: +12%)")
    args = parser.parse_args()

    text = open(args.text_file, encoding="utf-8").read().strip()
    voice_name = VOICES.get(args.voice.lower(), args.voice)
    asyncio.run(generate(text, args.out_dir, voice_name, args.rate))


if __name__ == "__main__":
    main()
