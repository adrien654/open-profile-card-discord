import { decodeText } from './extras.js';

// Ambient particles drawn on a canvas between the background and the card (Background and particles).
// Nothing runs for visitors who asked for reduced motion; the loop stops with the page.
export const PARTICLE_COLORS = { sakura: '#ffc1d6', snow: '#ffffff', stars: '#fff4dc', fireflies: '#d8ff6a', bubbles: '#bfe9ff', rain: '#b8cfff', leaves: '#e0892f', hearts: '#ff6f9c', embers: '#ff8a3d', confetti: '#ffd93d', dust: '#ffdf9e', notes: '#ffffff', emoji: '#ffffff' };
const SPEED = { slow: 0.55, normal: 1, fast: 1.7 };

// colour helpers
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = hex(a); const y = hex(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(' ') + ')'; };
const rgba = (c, a) => { const [r, g, b] = hex(c); return 'rgb(' + r + ' ' + g + ' ' + b + ' / ' + a + ')'; };

// Sprites are drawn once (per colour variant and blur level) then stamped with transforms each frame.
const BLURS = [0, 1.2, 3.2];
function sprite(size, blur, draw) {
  const pad = Math.ceil(blur * 3);
  const c = document.createElement('canvas');
  c.width = c.height = size + pad * 2;
  const g = c.getContext('2d');
  if (blur && 'filter' in g) g.filter = 'blur(' + blur + 'px)';
  g.translate(c.width / 2, c.height / 2);
  draw(g, size / 2);
  return c;
}
const PAINT = {
  sakura(g, r, col) {
    // five-petal blossoms are rare; a single notched petal is what drifts in the air
    const grd = g.createLinearGradient(0, r, 0, -r);
    grd.addColorStop(0, mix(col, '#c24f7a', 0.45)); grd.addColorStop(0.55, col); grd.addColorStop(1, mix(col, '#ffffff', 0.55));
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(0, r * 0.95);
    g.bezierCurveTo(r * 0.75, r * 0.45, r * 0.8, -r * 0.55, r * 0.32, -r * 0.92);
    g.quadraticCurveTo(r * 0.12, -r * 0.98, 0, -r * 0.72);
    g.quadraticCurveTo(-r * 0.12, -r * 0.98, -r * 0.32, -r * 0.92);
    g.bezierCurveTo(-r * 0.8, -r * 0.55, -r * 0.75, r * 0.45, 0, r * 0.95);
    g.fill();
    g.strokeStyle = rgba('#ffffff', 0.25); g.lineWidth = r * 0.05;
    g.beginPath(); g.moveTo(0, r * 0.8); g.quadraticCurveTo(r * 0.05, 0, 0, -r * 0.6); g.stroke();
  },
  leaves(g, r, col) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, -r);
    g.bezierCurveTo(r * 0.62, -r * 0.55, r * 0.58, r * 0.45, 0, r * 0.82);
    g.bezierCurveTo(-r * 0.58, r * 0.45, -r * 0.62, -r * 0.55, 0, -r);
    g.fill();
    g.strokeStyle = mix(col.startsWith('#') ? col : '#8a4a1c', '#3b1d08', 0.55); g.lineWidth = r * 0.06; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, r); g.lineTo(0, -r * 0.85); g.stroke();
    g.lineWidth = r * 0.035;
    for (const y of [-0.45, -0.1, 0.25]) { g.beginPath(); g.moveTo(0, y * r); g.lineTo(r * 0.34, (y - 0.22) * r); g.moveTo(0, y * r); g.lineTo(-r * 0.34, (y - 0.22) * r); g.stroke(); }
  },
  hearts(g, r, col) {
    const grd = g.createLinearGradient(0, -r, 0, r);
    grd.addColorStop(0, mix(col, '#ffffff', 0.4)); grd.addColorStop(1, col);
    g.fillStyle = grd; g.beginPath(); g.moveTo(0, r * 0.85);
    g.bezierCurveTo(-r * 1.3, -r * 0.05, -r * 0.75, -r, 0, -r * 0.35);
    g.bezierCurveTo(r * 0.75, -r, r * 1.3, -r * 0.05, 0, r * 0.85); g.fill();
  },
  confetti(g, r, col) { g.fillStyle = col; g.fillRect(-r * 0.42, -r * 0.8, r * 0.84, r * 1.6); },
  notes(g, r, col) {
    g.fillStyle = col; g.strokeStyle = col; g.lineWidth = r * 0.14;
    g.beginPath(); g.ellipse(-r * 0.45, r * 0.6, r * 0.27, r * 0.2, -0.35, 0, 7); g.ellipse(r * 0.45, r * 0.4, r * 0.27, r * 0.2, -0.35, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-r * 0.22, r * 0.58); g.lineTo(-r * 0.22, -r * 0.55); g.lineTo(r * 0.68, -r * 0.75); g.lineTo(r * 0.68, r * 0.38); g.stroke();
    g.lineWidth = r * 0.26; g.beginPath(); g.moveTo(-r * 0.28, -r * 0.5); g.lineTo(r * 0.74, -r * 0.72); g.stroke();
  },
  rain(g, r, col) { // a streak pointing down, bright at the head
    const grd = g.createLinearGradient(0, r, 0, -r);
    grd.addColorStop(0, rgba(col, 0.85)); grd.addColorStop(1, rgba(col, 0));
    g.strokeStyle = grd; g.lineWidth = r * 0.055; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, r * 0.96); g.lineTo(0, -r); g.stroke();
  },
  snow(g, r, col) {
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, r);
    grd.addColorStop(0, rgba(col, 1)); grd.addColorStop(0.45, rgba(col, 0.75)); grd.addColorStop(1, rgba(col, 0));
    g.fillStyle = grd; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  },
  bubbles(g, r, col) {
    const grd = g.createRadialGradient(0, 0, r * 0.55, 0, 0, r);
    grd.addColorStop(0, rgba(col, 0.03)); grd.addColorStop(0.8, rgba(col, 0.22)); grd.addColorStop(0.93, 'rgb(255 170 230 / .35)'); grd.addColorStop(1, 'rgb(150 255 240 / .1)');
    g.fillStyle = grd; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.strokeStyle = rgba('#ffffff', 0.35); g.lineWidth = r * 0.05; g.beginPath(); g.arc(0, 0, r * 0.97, 0, 7); g.stroke();
    g.fillStyle = rgba('#ffffff', 0.85); g.beginPath(); g.ellipse(-r * 0.38, -r * 0.42, r * 0.2, r * 0.11, -0.7, 0, 7); g.fill();
    g.fillStyle = rgba('#ffffff', 0.4); g.beginPath(); g.arc(r * 0.42, r * 0.38, r * 0.07, 0, 7); g.fill();
  },
  stars(g, r, col) {
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, r);
    grd.addColorStop(0, rgba('#ffffff', 1)); grd.addColorStop(0.12, rgba(col, 0.9)); grd.addColorStop(0.35, rgba(col, 0.18)); grd.addColorStop(1, rgba(col, 0));
    g.fillStyle = grd; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.fillStyle = rgba(col, 0.45);
    g.beginPath(); g.ellipse(0, 0, r, r * 0.035, 0, 0, 7); g.ellipse(0, 0, r * 0.035, r, 0, 0, 7); g.fill();
  },
  embers(g, r, col) { PAINT.fireflies(g, r, col); },
  dust(g, r, col) { PAINT.snow(g, r, col); },
  fireflies(g, r, col) {
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, r);
    grd.addColorStop(0, rgba('#ffffff', 1)); grd.addColorStop(0.1, rgba(col, 1)); grd.addColorStop(0.3, rgba(col, 0.35)); grd.addColorStop(1, rgba(col, 0));
    g.fillStyle = grd; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  },
};

export function startParticles(canvas, cfg, signal) {
  if (!canvas || !cfg || cfg.type === 'none' || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const g = canvas.getContext('2d');
  if (!g) return () => {};
  const type = cfg.type;
  if (type === 'emoji') PAINT.emoji = (sg, r) => { sg.font = `${r * 1.5}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText(cfg.emoji || '✨', 0, 0); };
  const color = cfg.color || PARTICLE_COLORS[type] || '#ffffff';
  const k = SPEED[cfg.speed] || 1;
  let w = 0; let h = 0; let raf = 0; let last = 0; let time = 0; let dpr = 1; let lite = false; let paused = false;
  const rnd = (a, b) => a + Math.random() * (b - a);

  const resize = () => {
    dpr = Math.min(lite ? 1 : 1.5, window.devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  const count = (type === 'rain' ? 2 : 1) * Math.max(6, Math.round(cfg.amount * Math.min(1.2, (w * h) / (1440 * 900)) ** 0.6));

  // colour variants: natural spread around the chosen colour
  const variants = type === 'leaves' ? [color, mix(color, '#b8321e', 0.55), mix(color, '#f2c230', 0.5), mix(color, '#7a4a22', 0.45)]
    : type === 'sakura' ? [color, mix(color, '#ffffff', 0.35), mix(color, '#f08cb0', 0.35)]
    : type === 'confetti' ? [color, '#ff6b6b', '#5ecbff', '#6bff95', '#b18cff']
    : type === 'hearts' ? [color, mix(color, '#ffffff', 0.35), mix(color, '#c2185b', 0.35)]
    : type === 'embers' ? [color, mix(color, '#ffd27a', 0.5), mix(color, '#ff3b1f', 0.5)]
    : [color];
  const toHex = (c) => (c.startsWith('#') ? c : '#' + c.match(/\d+/g).slice(0, 3).map((v) => (+v).toString(16).padStart(2, '0')).join(''));
  const BASE = { sakura: 22, leaves: 28, snow: 12, bubbles: 30, stars: 18, fireflies: 34, hearts: 18, embers: 13, confetti: 11, dust: 7, notes: 20, rain: 32, emoji: 20 };
  const sprites = PAINT[type] ? variants.map((v) => BLURS.map((b) => sprite(BASE[type] * 2, b, (sg, r) => PAINT[type](sg, r, toHex(v))))) : null;

  // depth z: 0 far (small, slow, dim, soft) → 1 near (big, fast, out of focus)
  const make = (initial) => {
    const z = Math.random() ** 1.6;
    const p = { z, x: rnd(-40, w + 40), y: initial ? rnd(-20, h) : rnd(-60, -20), v: Math.floor(Math.random() * variants.length),
      rot: rnd(0, 6.28), vrot: rnd(-1.2, 1.2), flip: rnd(0, 6.28), vflip: rnd(1.5, 4), sway: rnd(0, 6.28), a: rnd(0.75, 1), ph: rnd(0, 6.28), f: rnd(0.4, 1.1) };
    p.blur = z > 0.82 ? 2 : z < 0.18 ? 1 : 0;
    p.size = 0.5 + z * 1.05;
    if (type === 'dust') p.y = rnd(0, h);
    if (type === 'bubbles' || type === 'hearts' || type === 'embers' || type === 'notes') p.y = initial ? rnd(0, h) : h + rnd(20, 60);
    if (type === 'stars') { p.y = rnd(0, h); p.size = 0.35 + z * 0.9; p.blur = 0; }
    if (type === 'fireflies') { p.y = rnd(h * 0.25, h); p.ox = p.x; p.oy = p.y; p.blur = z > 0.85 ? 1 : 0; }
    if (type === 'rain') { p.blur = 0; p.y = initial ? rnd(-h, h) : rnd(-h * 0.3, -20); }
    return p;
  };
  const parts = Array.from({ length: count }, () => make(true)).sort((a, b) => a.z - b.z);
  let shoot = null; let nextShoot = rnd(4, 9);

  const stamp = (p, sx, sy, alpha) => {
    const img = sprites[p.v][p.blur];
    const d = img.width * p.size * 0.5;
    g.globalAlpha = alpha;
    // One matrix instead of save/translate/rotate/scale/restore for every particle.
    const c = Math.cos(p.rot) * dpr; const s = Math.sin(p.rot) * dpr;
    g.setTransform(c * sx, s * sx, -s * sy, c * sy, p.x * dpr, p.y * dpr);
    g.drawImage(img, -d / 2, -d / 2, d, d);
  };

  const step = (t) => {
    raf = requestAnimationFrame(step);
    if (last && t - last < 12) return; // 120/144 Hz screens: redrawing the glass above that often brings nothing
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016) * k;
    last = t; time += dt;
    // wind: slow swell plus occasional gusts
    const wind = Math.sin(time * 0.21) * 0.6 + Math.sin(time * 0.67 + 1.3) * 0.25 + Math.max(0, Math.sin(time * 0.09)) ** 6 * 1.4;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = type === 'embers' || type === 'dust' || type === 'fireflies' || type === 'stars' ? 'lighter' : 'source-over';
    const depthA = (z) => 0.35 + z * 0.6;

    for (const p of parts) {
      const sp = 0.35 + p.z * 0.9;
      if (type === 'sakura' || type === 'leaves') {
        p.flip += p.vflip * dt; p.sway += dt * 1.3; p.rot += p.vrot * dt;
        const flat = Math.abs(Math.cos(p.flip));                     // falls slower while lying flat on the air
        p.y += dt * sp * (type === 'leaves' ? 48 : 36) * (0.55 + 0.45 * (1 - flat));
        p.x += dt * sp * (Math.sin(p.sway) * 30 + wind * 55);
        const shade = 0.72 + 0.28 * flat;
        stamp(p, Math.cos(p.flip) * 0.85 + (Math.cos(p.flip) >= 0 ? 0.15 : -0.15), 1, p.a * depthA(p.z) * shade);
      } else if (type === 'emoji') {
        p.sway += dt; p.rot = Math.sin(p.sway) * 0.4;
        p.y += dt * sp * 40; p.x += dt * sp * (Math.sin(p.sway) * 18 + wind * 30);
        stamp(p, 1, 1, p.a * (0.5 + p.z * 0.5));
      } else if (type === 'snow') {
        p.sway += dt * 0.9;
        p.y += dt * sp * 34; p.x += dt * sp * (Math.sin(p.sway) * 14 + wind * 40);
        stamp(p, 1, 1, p.a * depthA(p.z));
      } else if (type === 'rain') {
        const vy = 900 * sp; const vx = wind * 160 * sp - 40;
        p.y += dt * vy; p.x += dt * vx;
        const len = 18 + 38 * p.z;
        p.rot = Math.atan2(-vx, vy);
        p.size = (len * 2) / sprites[0][0].width; // stamp() draws at width × size / 2
        stamp(p, 1, 1, depthA(p.z));
      } else if (type === 'confetti') {
        p.flip += p.vflip * 1.4 * dt; p.sway += dt * 1.6; p.rot += p.vrot * dt;
        p.y += dt * sp * 62; p.x += dt * sp * (Math.sin(p.sway) * 22 + wind * 40);
        stamp(p, Math.cos(p.flip), 1, p.a * depthA(p.z));
      } else if (type === 'hearts' || type === 'notes') {
        p.sway += dt * 1.2;
        p.y -= dt * sp * 34; p.x += dt * sp * (Math.sin(p.sway) * 20 + wind * 14);
        p.rot = Math.sin(p.sway * 0.9) * 0.35;
        stamp(p, 1, 1, p.a * depthA(p.z) * Math.min(1, Math.max(0, p.y / (h * 0.35))));
      } else if (type === 'embers') {
        p.sway += dt * 2.4; p.ph += dt * p.f * 9;
        p.y -= dt * sp * 70; p.x += dt * sp * (Math.sin(p.sway) * 26 + wind * 50);
        p.rot = 0;
        stamp(p, 1, 1, p.a * (0.6 + 0.4 * Math.sin(p.ph)) * Math.min(1, Math.max(0, p.y / (h * 0.6))));
      } else if (type === 'dust') {
        p.sway += dt * 0.5; p.ph += dt * p.f;
        p.x += dt * (Math.sin(p.sway) * 9 + wind * 10); p.y += dt * (Math.cos(p.sway * 0.8) * 7 - 3);
        p.rot = 0;
        stamp(p, 1, 1, (0.35 + 0.5 * Math.sin(p.ph) ** 2) * (0.4 + p.z * 0.6));
      } else if (type === 'bubbles') {
        p.sway += dt * 1.6; p.ph += dt * 3;
        p.y -= dt * sp * 40; p.x += dt * (Math.sin(p.sway) * 16 + wind * 12);
        p.rot = 0;
        stamp(p, 1 + Math.sin(p.ph) * 0.04, 1 - Math.sin(p.ph) * 0.04, p.a * (0.55 + p.z * 0.45));
      } else if (type === 'stars') {
        p.ph += dt * p.f * 1.8;
        p.x += dt * 2 * p.z; // very slow drift, like the sky turning
        const tw = 0.55 + 0.3 * Math.sin(p.ph) + 0.15 * Math.sin(p.ph * 2.7 + p.sway);
        p.rot = 0;
        stamp(p, 1, 1, Math.max(0, tw) * (0.5 + p.z * 0.5));
      } else if (type === 'fireflies') {
        p.ph += dt * p.f;
        p.sway += dt * 0.35;
        p.x = p.ox + Math.sin(p.sway * 1.3 + p.ph) * 60 + Math.sin(p.sway * 0.4) * 90;
        p.y = p.oy + Math.cos(p.sway * 0.9 + p.flip) * 40 - Math.sin(p.sway * 0.25) * 30;
        p.ox += dt * wind * 6;
        // real fireflies flash: short glow, long dark pause
        const cyc = (p.ph * 0.45 + p.flip) % 3;
        const flash = cyc < 1 ? Math.sin(cyc * Math.PI) ** 2 : 0.06;
        p.rot = 0;
        stamp(p, 1, 1, flash * (0.5 + p.z * 0.5));
      }
      if (type === 'stars' || type === 'fireflies') {
        if (p.x > w + 40) { p.x -= w + 80; if (p.ox !== undefined) p.ox -= w + 80; }
        if (p.x < -40) { p.x += w + 80; if (p.ox !== undefined) p.ox += w + 80; }
      } else if (p.y > h + 60 || p.y < -80 || p.x < -120 || p.x > w + 120) Object.assign(p, make(false));
    }

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (type === 'stars') {
      nextShoot -= dt;
      if (nextShoot <= 0 && !shoot) { shoot = { x: rnd(w * 0.1, w * 0.9), y: rnd(0, h * 0.4), life: 0, dx: rnd(0.6, 1) * (Math.random() < 0.5 ? -1 : 1) }; nextShoot = rnd(6, 14); }
      if (shoot) {
        shoot.life += dt;
        const q = shoot.life / 0.9;
        const hx = shoot.x + shoot.dx * q * 380; const hy = shoot.y + q * 190;
        const gr = g.createLinearGradient(hx, hy, hx - shoot.dx * 120, hy - 60);
        gr.addColorStop(0, rgba(color, 0.9 * Math.sin(Math.min(1, q) * Math.PI))); gr.addColorStop(1, rgba(color, 0));
        g.globalAlpha = 1; g.strokeStyle = gr; g.lineWidth = 1.4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx - shoot.dx * 120, hy - 60); g.stroke();
        if (q >= 1) shoot = null;
      }
    }
    g.globalAlpha = 1;
  };
  raf = requestAnimationFrame(step);
  window.addEventListener('resize', resize, { signal });
  const stop = () => { cancelAnimationFrame(raf); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); };
  stop.pause = (on) => {
    if (on === paused) return;
    paused = on; cancelAnimationFrame(raf); last = 0;
    if (!on) raf = requestAnimationFrame(step);
  };
  // Slow device: fewer particles on a smaller canvas (the near ones, more visible, are kept).
  stop.lighten = () => { if (lite) return; lite = true; parts.splice(0, Math.floor(parts.length * 0.45)); resize(); };
  return stop;
}

// Bio that writes its lines one after another (one phrase per line of the biography).
export function startBioFx(el, text, mode, signal) {
  if (!el) return () => {};
  const lines = String(text || '').split('\n').map((s) => s.trim()).filter(Boolean);
  if (!lines.length || mode === 'none' || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = text; return () => {}; }
  const out = el.querySelector('[data-bio-text]');
  let timer = 0; let li = 0; let n = 0; let dir = 1; let stopDecode = () => {};
  const chars = (s) => Array.from(s);
  const wait = (ms) => { timer = setTimeout(tick, ms); };
  function tick() {
    if (signal?.aborted) return;
    if (mode === 'decode') {
      const line = lines[li];
      li = (li + 1) % lines.length;
      stopDecode = decodeText(out, line, { signal, duration: 500 + chars(line).length * 22, done: () => { if (lines.length > 1) wait(2600); } });
      return undefined;
    }
    if (mode === 'words') {
      const words = lines[li].split(/\s+/);
      out.innerHTML = words.map((_, i) => `<span class="bw" style="--i:${i}"></span>`).join(' ');
      out.querySelectorAll('.bw').forEach((e, i) => { e.textContent = words[i]; });
      li = (li + 1) % lines.length;
      return lines.length > 1 ? wait(2600 + words.length * 130) : undefined;
    }
    const c = chars(lines[li]);
    if (mode === 'fade' || mode === 'slide') {
      out.classList.remove('in'); void out.offsetWidth;
      out.textContent = lines[li]; out.classList.add('in');
      li = (li + 1) % lines.length;
      return lines.length > 1 ? wait(3400) : undefined;
    }
    out.textContent = c.slice(0, n).join('');
    if (dir === 1 && n >= c.length) { if (lines.length === 1) return undefined; dir = -1; return wait(2200); }
    if (dir === -1 && n <= 0) { dir = 1; li = (li + 1) % lines.length; return wait(450); }
    n += dir;
    return wait(dir === 1 ? 55 : 25);
  }
  tick();
  return () => { clearTimeout(timer); stopDecode(); };
}
