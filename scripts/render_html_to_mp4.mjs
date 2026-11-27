#!/usr/bin/env node
/**
 * render_html_to_mp4.mjs — Renderiza qualquer episódio HTML animado (Canvas 2D + Web Audio)
 * em MP4 Full HD vertical (1080×1920 @ 30fps, H.264 + AAC 192k) usando Chrome Headless + FFmpeg.
 *
 * Uso:
 *   node scripts/render_html_to_mp4.mjs \
 *     --html episodios/01-cartao-de-credito/cartao-credito-explicado.html \
 *     --out episodios/01-cartao-de-credito/cartao-de-credito-explicado.mp4 \
 *     --workers 4
 */

import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function parseArgs(argv) {
  const args = { workers: 4, fps: 30 };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--html') args.html = path.resolve(argv[++i]);
    else if (k === '--out') args.out = path.resolve(argv[++i]);
    else if (k === '--workers') args.workers = Number(argv[++i]) || 4;
    else if (k === '--fps') args.fps = Number(argv[++i]) || 30;
    else if (k === '--chrome') args.chrome = argv[++i];
    else if (k === '--ffmpeg') args.ffmpeg = argv[++i];
  }
  if (!args.html || !args.out) {
    console.error('Uso: node scripts/render_html_to_mp4.mjs --html <arquivo.html> --out <saida.mp4> [--workers 4]');
    process.exit(1);
  }
  return args;
}

function findBinary(explicit, candidates) {
  if (explicit && fs.existsSync(explicit)) return explicit;
  for (const c of candidates) {
    if (c.includes('/')) {
      if (fs.existsSync(c)) return c;
    } else {
      try {
        return execFileSync('which', [c], { encoding: 'utf8' }).trim();
      } catch {}
    }
  }
  throw new Error(`Binário não encontrado. Tente instalar ou passar flag explícita (${candidates.join(', ')}).`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(url) { this.url = url; this.id = 0; this.pending = new Map(); }
  connect() {
    return new Promise((res, rej) => {
      this.ws = new WebSocket(this.url);
      this.ws.addEventListener('open', res);
      this.ws.addEventListener('error', rej);
      this.ws.addEventListener('message', (ev) => {
        const m = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
        if (m.id && this.pending.has(m.id)) {
          const { res, rej } = this.pending.get(m.id);
          this.pending.delete(m.id);
          m.error ? rej(new Error(m.error.message)) : res(m.result);
        }
      });
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalJS(expression, awaitPromise = false) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result?.value;
  }
  close() { try { this.ws.close(); } catch {} }
}

async function openPage(chromeBin, htmlPath, port) {
  const proc = spawn(chromeBin, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--disable-background-timer-throttling', '--autoplay-policy=no-user-gesture-required',
    `--remote-debugging-port=${port}`, '--window-size=1080,1920', `file://${htmlPath}`
  ], { stdio: 'ignore' });

  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      wsUrl = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl)?.webSocketDebuggerUrl;
    } catch {}
    if (!wsUrl) await sleep(200);
  }
  if (!wsUrl) { proc.kill('SIGKILL'); throw new Error(`Chrome CDP timeout na porta ${port}`); }

  const cdp = new CDP(wsUrl);
  await cdp.connect();
  await cdp.send('Runtime.enable');
  for (let i = 0; i < 40; i++) {
    if (await cdp.evalJS('typeof renderAt === "function"')) break;
    await sleep(150);
  }
  return { proc, cdp };
}

async function mixAudioToWav(chromeBin, htmlPath, wavPath) {
  const { proc, cdp } = await openPage(chromeBin, htmlPath, 9235);
  try {
    const info = await cdp.evalJS(`(async () => {
      const tmpAc = new AudioContext();
      const narrBuf = await tmpAc.decodeAudioData(b64ToBuf(AUDIO_B64));
      const dur = narrBuf.duration + 0.5;
      tmpAc.close();
      const sr = 48000;
      const offAc = new OfflineAudioContext(2, Math.ceil(dur * sr), sr);
      const master = offAc.createGain(); master.gain.value = 1.0; master.connect(offAc.destination);
      const ns = offAc.createBufferSource(); ns.buffer = narrBuf; ns.connect(master); ns.start(0);
      if (typeof CUES !== 'undefined' && typeof playSfx === 'function') {
        const sfxBus = offAc.createGain(); sfxBus.gain.value = 0.32; sfxBus.connect(master);
        CUES.forEach(c => playSfx(offAc, sfxBus, c.ty, c.t, c.v));
      }
      const rendered = await offAc.startRendering();
      const ch0 = rendered.getChannelData(0), ch1 = rendered.getChannelData(1), n = rendered.length;
      const wavBuf = new ArrayBuffer(44 + n * 4);
      const dv = new DataView(wavBuf);
      const wStr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
      wStr(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); wStr(8, 'WAVE');
      wStr(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
      dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true);
      wStr(36, 'data'); dv.setUint32(40, n * 4, true);
      let p = 44;
      for (let i = 0; i < n; i++) {
        const s0 = Math.max(-1, Math.min(1, ch0[i])), s1 = Math.max(-1, Math.min(1, ch1[i]));
        dv.setInt16(p, s0 < 0 ? s0 * 32768 : s0 * 32767, true);
        dv.setInt16(p + 2, s1 < 0 ? s1 * 32768 : s1 * 32767, true);
        p += 4;
      }
      window.__WAV = new Uint8Array(wavBuf);
      return { dur, wavLen: window.__WAV.length };
    })()`, true);

    const fd = fs.openSync(wavPath, 'w');
    const step = 2 * 1024 * 1024;
    for (let off = 0; off < info.wavLen; off += step) {
      const b64 = await cdp.evalJS(`(() => {
        const sub = window.__WAV.subarray(${off}, ${Math.min(off + step, info.wavLen)});
        let bin = '';
        for (let i = 0; i < sub.length; i += 8192) bin += String.fromCharCode.apply(null, sub.subarray(i, i + 8192));
        return btoa(bin);
      })()`);
      fs.writeSync(fd, Buffer.from(b64, 'base64'));
    }
    fs.closeSync(fd);
    return info.dur;
  } finally {
    cdp.close();
    try { proc.kill('SIGKILL'); } catch {}
  }
}

async function renderSegment(chromeBin, ffmpegBin, htmlPath, dur, fps, workerIdx, startFrame, endFrame, outSeg) {
  const { proc, cdp } = await openPage(chromeBin, htmlPath, 9240 + workerIdx);
  try {
    await cdp.evalJS(`(() => {
      window.__OFF = document.createElement('canvas');
      window.__OFF.width = 1080; window.__OFF.height = 1920;
      window.__OFF_CTX = window.__OFF.getContext('2d');
      DUR = ${dur};
      window.__rf = (f) => { renderAt(window.__OFF_CTX, f / ${fps}, 1); return window.__OFF.toDataURL('image/jpeg', 0.92).slice(23); };
    })()`);

    const ff = spawn(ffmpegBin, [
      '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps), '-i', '-',
      '-c:v', 'libx264', '-profile:v', 'main', '-level', '4.1', '-preset', 'fast', '-crf', '18',
      '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      outSeg
    ], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', (d) => (err += d.toString()));
    const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error(err.slice(-400))))));

    for (let f = startFrame; f < endFrame; f++) {
      const b64 = await cdp.evalJS(`window.__rf(${f})`);
      if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await done;
  } finally {
    cdp.close();
    try { proc.kill('SIGKILL'); } catch {}
  }
}

async function main() {
  const args = parseArgs(process.argv);
  const chromeBin = findBinary(args.chrome, ['google-chrome', 'chromium', 'chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']);
  const ffmpegBin = findBinary(args.ffmpeg, ['ffmpeg']);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'render-mp4-'));
  const wavPath = path.join(tmpDir, 'mix.wav');

  try {
    console.log('[1/3] Mixando locução + SFX...');
    const dur = await mixAudioToWav(chromeBin, args.html, wavPath);
    const totalFrames = Math.ceil(dur * args.fps);
    console.log(`[2/3] Renderizando ${totalFrames} quadros (${dur.toFixed(2)}s @ ${args.fps}fps) em ${args.workers} workers...`);

    const per = Math.ceil(totalFrames / args.workers);
    const segs = [];
    const tasks = [];
    for (let i = 0; i < args.workers; i++) {
      const s = i * per;
      const e = Math.min(totalFrames, s + per);
      if (s >= e) break;
      const segFile = path.join(tmpDir, `seg_${i}.mp4`);
      segs.push(segFile);
      tasks.push(renderSegment(chromeBin, ffmpegBin, args.html, dur, args.fps, i, s, e, segFile));
    }
    await Promise.all(tasks);

    console.log('[3/3] Unindo vídeo + áudio em MP4 H.264...');
    const listFile = path.join(tmpDir, 'concat.txt');
    fs.writeFileSync(listFile, segs.map((f) => `file '${f}'`).join('\n'));
    fs.mkdirSync(path.dirname(args.out), { recursive: true });

    await new Promise((res, rej) => {
      const ff = spawn(ffmpegBin, [
        '-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-i', wavPath,
        '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', args.out
      ], { stdio: ['ignore', 'ignore', 'pipe'] });
      let err = ''; ff.stderr.on('data', (d) => (err += d.toString()));
      ff.on('close', (c) => (c === 0 ? res() : rej(new Error(err.slice(-400)))));
    });

    const stat = fs.statSync(args.out);
    console.log(`✅ MP4 pronto: ${args.out} (${(stat.size / 1048576).toFixed(2)} MB)`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
