// Browser side of build.mjs: draws one frame of the collection as a looping WebP.
import { makeRenderer } from './engine.js';
import { SCENES } from './scenes.js';
import { SCENES2 } from './scenes2.js';
import { SCENES3 } from './scenes3.js';
import { CORNERS } from './corners.js';
export const PICTURES = { ...SCENES, ...SCENES2, ...SCENES3 };
export { CORNERS };
export const SPOTS = { tl: [1, 1], tr: [-1, 1], bl: [1, -1], br: [-1, -1] };
const u8 = async (canvas, q) => new Uint8Array(await (await new Promise((r) => canvas.toBlob(r, 'image/webp', q))).arrayBuffer());
const four = (s) => [...s].map((c) => c.charCodeAt(0));
const le = (v, n) => Array.from({ length: n }, (_, i) => Math.floor(v / 256 ** i) & 255);
const chunk = (id, ...parts) => { const n = parts.reduce((a, p) => a + p.length, 0); return [Uint8Array.from([...four(id), ...le(n, 4)]), ...parts, new Uint8Array(n & 1)]; };
// The image data of a still WebP: its ALPH and VP8/VP8L chunks.
function payload(file) {
  const out = [];
  for (let i = 12; i + 8 <= file.length;) {
    const id = String.fromCharCode(...file.subarray(i, i + 4)); const n = file[i + 4] | (file[i + 5] << 8) | (file[i + 6] << 16) | (file[i + 7] << 24);
    if (id === 'ALPH' || id === 'VP8 ' || id === 'VP8L') out.push(file.slice(i, i + 8 + n + (n & 1)));
    i += 8 + n + (n & 1);
  }
  return out;
}
const canvas = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
let mkP; let mkC;
export async function record(kind, key, spot, { size, frames, ms, quality, still = 0.12 }) {
  const mk = kind === 'card' ? (mkC ??= makeRenderer(size, 2, true)) : (mkP ??= makeRenderer(size, 2));
  const draw = mk(kind === 'card' ? CORNERS[key][1] : PICTURES[key]);
  const cv = canvas(size); const g = cv.getContext('2d', { willReadFrequently: true });
  const shoot = (t) => { g.clearRect(0, 0, size, size); draw(t, cv, SPOTS[spot]); const px = g.getImageData(0, 0, size, size).data; for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { const k = Math.min(1, Math.max(0, px[i] - 5) / 55); px[i] = Math.round((px[i] * k * (2 - k)) / 5) * 5; } return px; }; // coarser glow: the transparency is stored without loss and would weigh too much
  g.putImageData(new ImageData(shoot(still), size), 0, 0); const poster = await u8(cv, 0.86);
  const anmf = []; let sent = null; let hold = 0; const N = size * size;
  const count = [0, 0]; let hx = 0; let hy = 0;
  for (let f = 0; f < frames; f++) {
    const px = shoot(f / frames);
    let x0 = size; let y0 = size; let x1 = -1; let y1 = -1; let hard = false; const diff = new Uint8Array(N);
    if (!f) { // main hue, used to recolour the frame
      for (let i = 0; i < N * 4; i += 16) { const [r, gg, b, a] = [px[i], px[i + 1], px[i + 2], px[i + 3]]; const mx = Math.max(r, gg, b); const w = (mx - Math.min(r, gg, b)) * a; hx += w * (r - (gg + b) / 2); hy += w * (gg - b) * 0.866; }
      x0 = y0 = 0; x1 = y1 = size - 1; diff.fill(1); hard = true; sent = new Uint8ClampedArray(px);
    } else {
      for (let i = 0; i < N; i++) {
        const k = i * 4; const a = px[k + 3]; const b = sent[k + 3];
        let d = Math.abs(a - b) * 1.5;
        for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(px[k + c] * a - sent[k + c] * b) / 255);
        if (d <= 7) continue;
        diff[i] = 1; const x = i % size; const y = (i - x) / size;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (a < 250 && b > 0) hard = true;
      }
    }
    if (x1 < 0) { hold++; const d = anmf[anmf.length - 1][1]; const v = ms * (hold + 1); d[12] = v & 255; d[13] = v >> 8; continue; }
    hold = 0; x0 &= ~1; y0 &= ~1;
    const w = x1 - x0 + 1; const h = y1 - y0 + 1; const part = canvas(w, h); const pg = part.getContext('2d'); const im = pg.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y + y0) * size + x + x0; if (!hard && !diff[i]) continue;
      for (let c = 0; c < 4; c++) im.data[(y * w + x) * 4 + c] = sent[i * 4 + c] = px[i * 4 + c];
    }
    pg.putImageData(im, 0, 0);
    anmf.push(chunk('ANMF', Uint8Array.from([...le(x0 / 2, 3), ...le(y0 / 2, 3), ...le(w - 1, 3), ...le(h - 1, 3), ...le(ms, 3), hard ? 2 : 0]), ...payload(await u8(part, quality))));
  }
  const body = [...chunk('VP8X', Uint8Array.from([0x12, 0, 0, 0, ...le(size - 1, 3), ...le(size - 1, 3)])), ...chunk('ANIM', Uint8Array.from([0, 0, 0, 0, 0, 0])), ...anmf.flat()];
  const total = body.reduce((a, p) => a + p.length, 4);
  const b64 = (blob) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1] || ''); fr.readAsDataURL(blob); });
  return { hue: Math.round((Math.atan2(hy, hx) * 180) / Math.PI + 360) % 360, loop: await b64(new Blob([Uint8Array.from([...four('RIFF'), ...le(total, 4), ...four('WEBP')]), ...body])), still: await b64(new Blob([poster])) };
}
