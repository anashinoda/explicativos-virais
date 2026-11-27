#!/usr/bin/env python3
import asyncio, sys, os, edge_tts

VOICES = {
    "antonio": "pt-BR-AntonioNeural",
    "francisca": "pt-BR-FranciscaNeural",
    "thalita": "pt-BR-ThalitaMultilingualNeural"
}

async def generate(text, out_mp3, out_vtt=None, voice="antonio", rate="+10%"):
    voice_name = VOICES.get(voice.lower(), VOICES["antonio"])
    communicate = edge_tts.Communicate(text, voice_name, rate=rate)
    if out_vtt:
        sub_maker = edge_tts.SubMaker()
        with open(out_mp3, "wb") as file:
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    file.write(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    sub_maker.feed(chunk)
        with open(out_vtt, "w", encoding="utf-8") as file:
            file.write(sub_maker.get_srt())
    else:
        await communicate.save(out_mp3)

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Uso: python3 generate_audio.py <texto_ou_arquivo.txt> <saida.mp3> [saida.srt] [voz: antonio|francisca|thalita] [rate: +10%]")
        sys.exit(1)
    src = sys.argv[1]
    out_mp3 = sys.argv[2]
    out_vtt = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3].endswith(('.srt', '.vtt')) else None
    voice = sys.argv[4] if len(sys.argv) > 4 else "antonio"
    rate = sys.argv[5] if len(sys.argv) > 5 else "+10%"
    
    if os.path.exists(src):
        with open(src, "r", encoding="utf-8") as f:
            text = f.read()
    else:
        text = src
        
    asyncio.run(generate(text, out_mp3, out_vtt, voice, rate))
    print(f"Sucesso: {out_mp3} gerado com a voz {voice} (rate: {rate})")
