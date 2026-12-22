// Frames around the picture and the card (dashboard › Frames). The images are 3D scenes rendered by tools/frames:
//   public/frames/<key>.webp              picture frame, 1.8 times the picture, looping
//   public/frames/card/<key>-<corner>.webp  one corner of a card frame
//   …-still.webp                          same, not moving: thumbnails, light mode, visitors who want less motion
import HUES from './frame-hues.js';

const TWO = new Set(['sakura', 'roses', 'notes', 'rainbow', 'autumn', 'laurel', 'butterflies']); // only two opposite corners

// Turns the main hue of a frame into the colour chosen by the owner.
function tint(hue, color) {
  if (!/^#[0-9a-f]{6}$/i.test(color || '')) return '';
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const max = Math.max(r, g, b); const d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d) * 60 : max === g ? ((b - r) / d) * 60 + 120 : ((r - g) / d) * 60 + 240;
  return ` style="filter:hue-rotate(${Math.round(h - hue)}deg) saturate(${(0.1 + (max ? d / max : 0) * 1.05).toFixed(2)})"`;
}
const image = (cls, name, style, still) => (still
  ? `<img class="fr-img ${cls}" src="/frames/${name}-still.webp" data-loop="/frames/${name}.webp" alt="" loading="lazy" decoding="async"${style}>`
  : `<picture><source media="(prefers-reduced-motion: reduce)" srcset="/frames/${name}-still.webp"><img class="fr-img ${cls}" src="/frames/${name}.webp" alt="" decoding="async"${style}></picture>`);

export function avatarFrame(key, color = '', still = false) {
  const hue = HUES.picture[key];
  if (hue === undefined) return null;
  return { back: '', front: `<canvas class="pf-aura" data-aura="${key}" aria-hidden="true"></canvas>${image('pf-avframe', key, tint(hue, color), still)}` };
}
export function cardFrameHtml(key, color = '', still = false) {
  const hue = HUES.card[key];
  if (hue === undefined) return '';
  const style = tint(hue, color);
  return `<div class="pf-cframe" aria-hidden="true"><canvas class="pf-aura" data-aura-card="${key}"></canvas>${(TWO.has(key) ? ['tl', 'br'] : ['tl', 'tr', 'bl', 'br']).map((s) => image(s, `card/${key}-${s}`, style, still)).join('')}</div>`;
}
// Slow devices: the images stop moving.
export const freezeFrames = (root) => root.querySelectorAll('.fr-img').forEach((i) => { if (!i.src.endsWith('-still.webp')) i.src = i.src.replace('.webp', '-still.webp'); });
// Thumbnails for the dashboard.
export const frameThumb = (key) => `<span class="fr-thumb"><i></i>${avatarFrame(key, '', true)?.front || ''}</span>`;
export const cardFrameThumb = (key) => `<span class="cf-thumb"><i></i>${cardFrameHtml(key, '', true)}</span>`;
