// Extra effects of the card (dashboard › Effects): animated border, avatar, background movement, ambience,
// click effects, decoding text, and the automatic "light" mode for slow devices.
// Everything that loops only animates transform or opacity, so the browser never has to repaint the card.
import { avatarFrame } from './frames.js';

const NONE = 'none';
const graphemes = (s) => {
  try { return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((x) => x.segment); } catch { return Array.from(s); }
};

export const borderHtml = (fx) => (fx.border === NONE ? '' : `<div class="pf-border fxb-${fx.border}" aria-hidden="true"><i></i></div>`);
export const shineHtml = (fx) => (fx.shine === NONE ? '' : `<div class="pf-sweep fxs-${fx.shine}" aria-hidden="true"><i></i></div>`);
export const overlayHtml = (fx) => (fx.overlay === NONE ? '' : `<div class="pf-overlay ov-${fx.overlay}" aria-hidden="true"><i></i><i></i><i></i></div>`);
export function avatarFxHtml(fx, shape, inner, dot = '') {
  // An imported frame image wins over the drawn ones.
  const fr = fx.frameMedia ? { back: '', front: `<img class="pf-avimgframe" src="/m/${fx.frameMedia}" alt="" decoding="async">` } : avatarFrame(fx.frame);
  if (fx.avatar === NONE && !fr && !dot) return inner;
  const back = fx.avatar === 'ring' || fx.avatar === 'rainbow' ? `<span class="pf-avring av-${shape}" aria-hidden="true"><b></b></span>`
    : fx.avatar === 'waves' ? `<span class="pf-avwave av-${shape}" aria-hidden="true"></span><span class="pf-avwave av-${shape}" aria-hidden="true"></span>`
    : fx.avatar === 'glow' ? '<span class="pf-avglow" aria-hidden="true"></span>' : '';
  return `<div class="pf-avwrap avfx-${fx.avatar}${fr ? ' framed' : ''}"${fr && fx.frameColor ? ` style="--fr:${fx.frameColor}"` : ''}>${back}${fr ? fr.back : ''}${inner}${fr ? fr.front : ''}${dot}</div>`;
}

// ---------------- text that decodes itself ----------------
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=<>/?';
export function decodeText(el, text, { signal, duration = 900, done } = {}) {
  const c = graphemes(text);
  const t0 = performance.now(); let last = 0; let raf = 0;
  const step = (t) => {
    if (signal?.aborted || !el.isConnected) return;
    const k = Math.max(0, Math.min(1, (t - t0) / duration));
    if (t - last > 40 || k === 1) {
      last = t;
      const n = Math.floor(k * c.length);
      el.textContent = c.map((ch, i) => (i < n || /\s/.test(ch) ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join('');
    }
    if (k < 1) raf = requestAnimationFrame(step); else { el.textContent = text; done?.(); }
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}
export function startNameDecode(el, signal) {
  if (!el) return () => {};
  const text = el.dataset.text; const out = el.querySelector('span');
  let timer = 0; let stop = () => {};
  const run = () => { stop = decodeText(out, text, { signal, duration: 1100, done: () => { timer = setTimeout(run, 7000); } }); };
  run();
  return () => { clearTimeout(timer); stop(); out.textContent = text; };
}

// ---------------- click effects (mouse and touch) ----------------
const HEART = 'M12 21C5 15.5 2 12 2 8.2 2 5.3 4.2 3 7 3c2 0 3.9 1.1 5 3 1.100-1.900 3-3 5-3 2.800 0 5 2.300 5 5.200C22 12 19 15.500 12 21Z';
const SHAPES = {
  hearts: [HEART],
  petals: ['M12 22C20 17 20 6 15.500 2.500 14 1.500 12.500 3.500 12 5 11.500 3.500 10 1.500 8.500 2.500 4 6 4 17 12 22Z'],
  stars: ['M12 1.500 14.600 9.400 22.500 12 14.600 14.600 12 22.500 9.400 14.600 1.500 12 9.400 9.400Z'],
  notes: ['M9 18.500A3.500 3.500 0 1 1 7 15.300V4l12-2.500v13A3.500 3.500 0 1 1 17 11.300V6L9 7.700Z'],
  confetti: ['M3 8h18v8H3Z'],
};
const TINT = { hearts: ['#ff5c8a', '#ff8fb1', '#ff3d6e'], petals: ['#ffc1d6', '#ff9ec4', '#ffe3ec'], stars: ['#fff4dc', '#ffe08a', '#ffffff'], notes: ['#1ed760', '#8ef0b1', '#ffffff'], confetti: ['#ff6b6b', '#ffd93d', '#6bff95', '#5ecbff', '#b18cff'] };
export function startClickFx(root, fx, signal) {
  if (fx.click === NONE || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const layer = document.createElement('div');
  layer.className = 'pf-clicks';
  layer.setAttribute('aria-hidden', 'true');
  root.append(layer);
  const end = (el, a) => a.finished.then(() => el.remove(), () => el.remove());
  const rnd = (a, b) => a + Math.random() * (b - a);

  const ripple = (x, y) => {
    for (let i = 0; i < (fx.click === 'shock' ? 3 : 1); i++) {
      const r = document.createElement('i');
      r.className = 'pf-ripple';
      r.style.left = x + 'px'; r.style.top = y + 'px';
      if (fx.color) r.style.borderColor = fx.color;
      layer.append(r);
      end(r, r.animate([{ transform: 'scale(.05)', opacity: 0.9 }, { transform: `scale(${1 - i * 0.22})`, opacity: 0 }], { duration: 650 + i * 120, delay: i * 90, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }));
    }
  };
  const burst = (x, y) => {
    const emoji = fx.click === 'emoji' ? fx.emoji || '🎉' : '';
    const paths = SHAPES[fx.click] || []; const cols = fx.color ? [fx.color, fx.color, '#ffffff'] : TINT[fx.click] || ['#fff'];
    const n = fx.click === 'confetti' ? 18 : 10;
    for (let i = 0; i < n; i++) {
      const s = emoji ? document.createElement('i') : document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const size = emoji ? rnd(18, 30) : fx.click === 'confetti' ? rnd(7, 11) : rnd(11, 20);
      if (!emoji) s.setAttribute('viewBox', '0 0 24 24');
      s.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;color:${cols[i % cols.length]}`;
      if (emoji) { s.textContent = emoji; s.style.font = `normal ${size}px/1 system-ui`; s.style.width = 'auto'; } else s.innerHTML = `<path fill="currentColor" d="${paths[i % paths.length]}"/>`;
      layer.append(s);
      const a = rnd(0, Math.PI * 2); const d = rnd(36, 96); const rot = rnd(-260, 260);
      const dx = Math.cos(a) * d; const dy = Math.sin(a) * d - 26;
      end(s, s.animate([
        { transform: 'translate(0,0) scale(.3)', opacity: 1, easing: 'cubic-bezier(.1,.8,.4,1)' },
        { transform: `translate(${dx}px,${dy}px) rotate(${rot * 0.6}deg) scale(1)`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(.5,0,.8,.5)' },
        { transform: `translate(${dx * 1.25}px,${dy + 90}px) rotate(${rot}deg) scale(.7)`, opacity: 0 },
      ], { duration: rnd(850, 1300), fill: 'both' }));
    }
  };
  root.addEventListener('pointerdown', (e) => {
    if (e.button || layer.childElementCount > 90) return; // several quick clicks never pile up
    if (fx.click === 'ripple' || fx.click === 'shock') ripple(e.clientX, e.clientY); else burst(e.clientX, e.clientY);
  }, { signal, passive: true });
  return () => layer.remove();
}

// ---------------- automatic light mode ----------------
// Measures the real frame rate once the card has settled. If the device cannot keep up, `onSlow` removes the
// expensive parts (glass refraction, ambience, some particles). Two slow measures in a row are needed.
export function watchFrames(onSlow, signal) {
  let timer = 0; let raf = 0; let slow = 0; let rounds = 0;
  const measure = () => {
    const gaps = []; let last = 0;
    const tick = (t) => {
      if (signal.aborted) return;
      if (document.hidden) { again(2000); return; }
      if (last) gaps.push(t - last);
      last = t;
      if (gaps.length < 60) { raf = requestAnimationFrame(tick); return; }
      gaps.sort((a, b) => a - b);
      slow = gaps[30] > 24 || gaps[48] > 34 ? slow + 1 : 0; // under ~42 fps
      if (slow >= 2) { onSlow(); return; }
      if (++rounds < 5) again(slow ? 600 : 4000);
    };
    raf = requestAnimationFrame(tick);
  };
  const again = (ms) => { clearTimeout(timer); timer = setTimeout(measure, ms); };
  again(1800);
  return () => { clearTimeout(timer); cancelAnimationFrame(raf); };
}
