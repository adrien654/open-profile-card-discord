// Living light around the frames: fire, lightning, comets, plasma, equalizer, mist, rays, petals in orbit…
// One canvas per frame. Everything follows a path (the circle of the picture, or the outline of the card) and
// is erased inside it, so that the face and the texts always stay clean. Nothing runs when the page is hidden,
// when the visitor asks for less motion, or in light mode.
export const AVATAR_BOX = 2.6; // canvas width compared with the picture
export const CARD_MARGIN = 60; // room around the card for the light
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[Math.floor(Math.random() * l.length)];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgba = (h, a) => `rgb(${rgb(h).join(' ')} / ${a})`;
const mix = (a, b, t) => { const x = rgb(a); const y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// ---------------- sprites, drawn once ----------------
const cache = new Map();
function sprite(name, size, draw) {
  if (!cache.has(name)) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.translate(size / 2, size / 2);
    draw(g, size / 2);
    cache.set(name, c);
  }
  return cache.get(name);
}
const glowOf = (c) => sprite('g' + c, 64, (g, r) => {
  const d = g.createRadialGradient(0, 0, 0, 0, 0, r);
  d.addColorStop(0, '#fff'); d.addColorStop(0.12, mix(c, '#ffffff', 0.6)); d.addColorStop(0.32, rgba(c, 0.55)); d.addColorStop(1, rgba(c, 0));
  g.fillStyle = d; g.fillRect(-r, -r, r * 2, r * 2);
});
const softOf = (c) => sprite('s' + c, 64, (g, r) => {
  const d = g.createRadialGradient(0, 0, 0, 0, 0, r);
  d.addColorStop(0, rgba(c, 0.85)); d.addColorStop(0.45, rgba(c, 0.35)); d.addColorStop(1, rgba(c, 0));
  g.fillStyle = d; g.fillRect(-r, -r, r * 2, r * 2);
});
const lit = (g, r, c) => { const d = g.createLinearGradient(-r * 0.6, -r, r * 0.6, r); d.addColorStop(0, mix(c, '#ffffff', 0.65)); d.addColorStop(0.5, c); d.addColorStop(1, mix(c, '#000000', 0.35)); return d; };
const SHAPE = {
  petal(g, r, c) { g.fillStyle = lit(g, r, c); g.beginPath(); g.moveTo(0, r * 0.9); g.bezierCurveTo(r * 0.85, r * 0.3, r * 0.7, -r * 0.8, r * 0.2, -r * 0.85); g.lineTo(0, -r * 0.6); g.lineTo(-r * 0.2, -r * 0.85); g.bezierCurveTo(-r * 0.7, -r * 0.8, -r * 0.85, r * 0.3, 0, r * 0.9); g.fill(); },
  leaf(g, r, c) { g.fillStyle = lit(g, r, c); g.beginPath(); g.moveTo(0, -r * 0.95); g.bezierCurveTo(r * 0.8, -r * 0.4, r * 0.6, r * 0.5, 0, r * 0.8); g.bezierCurveTo(-r * 0.6, r * 0.5, -r * 0.8, -r * 0.4, 0, -r * 0.95); g.fill(); g.strokeStyle = 'rgb(0 0 0 / .3)'; g.lineWidth = r * 0.07; g.beginPath(); g.moveTo(0, r * 0.95); g.lineTo(0, -r * 0.7); g.stroke(); },
  heart(g, r, c) { g.fillStyle = lit(g, r, c); g.beginPath(); g.moveTo(0, r * 0.85); g.bezierCurveTo(-r * 1.3, -r * 0.05, -r * 0.75, -r, 0, -r * 0.35); g.bezierCurveTo(r * 0.75, -r, r * 1.3, -r * 0.05, 0, r * 0.85); g.fill(); g.fillStyle = 'rgb(255 255 255 / .6)'; g.beginPath(); g.ellipse(-r * 0.4, -r * 0.4, r * 0.18, r * 0.1, -0.7, 0, 7); g.fill(); },
  flake(g, r, c) { g.strokeStyle = mix(c, '#ffffff', 0.5); g.lineWidth = r * 0.12; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * 0.85); g.moveTo(0, -r * 0.5); g.lineTo(-r * 0.25, -r * 0.75); g.moveTo(0, -r * 0.5); g.lineTo(r * 0.25, -r * 0.75); g.stroke(); } },
  star(g, r, c) { const d = g.createRadialGradient(0, 0, 0, 0, 0, r); d.addColorStop(0, '#fff'); d.addColorStop(0.35, mix(c, '#ffffff', 0.4)); d.addColorStop(1, rgba(c, 0.2)); g.fillStyle = d; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; const q = i % 2 ? r * 0.16 : r * 0.95; g.lineTo(Math.sin(a) * q, -Math.cos(a) * q); } g.fill(); },
  bubble(g, r, c) { const d = g.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 0.95); d.addColorStop(0, rgba(c, 0.05)); d.addColorStop(0.85, rgba(c, 0.4)); d.addColorStop(1, rgba(mix(c, '#ffffff', 0.7), 0.9)); g.fillStyle = d; g.beginPath(); g.arc(0, 0, r * 0.92, 0, 7); g.fill(); g.fillStyle = 'rgb(255 255 255 / .9)'; g.beginPath(); g.ellipse(-r * 0.35, -r * 0.4, r * 0.2, r * 0.11, -0.7, 0, 7); g.fill(); },
  note(g, r, c) { g.fillStyle = g.strokeStyle = mix(c, '#ffffff', 0.35); g.lineWidth = r * 0.14; g.beginPath(); g.ellipse(-r * 0.2, r * 0.55, r * 0.32, r * 0.23, -0.35, 0, 7); g.fill(); g.beginPath(); g.moveTo(r * 0.08, r * 0.5); g.lineTo(r * 0.08, -r * 0.75); g.quadraticCurveTo(r * 0.7, -r * 0.4, r * 0.45, r * 0.05); g.stroke(); },
  pixel(g, r, c) { g.fillStyle = c; g.fillRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2); g.fillStyle = 'rgb(255 255 255 / .55)'; g.fillRect(-r * 0.6, -r * 0.6, r * 0.45, r * 0.45); },
  strip(g, r, c) { g.fillStyle = lit(g, r, c); g.fillRect(-r * 0.3, -r * 0.7, r * 0.6, r * 1.4); },
  gem(g, r, c) { g.fillStyle = lit(g, r, c); g.beginPath(); g.moveTo(0, -r * 0.9); g.lineTo(r * 0.55, 0); g.lineTo(0, r * 0.9); g.lineTo(-r * 0.55, 0); g.fill(); g.fillStyle = 'rgb(255 255 255 / .45)'; g.beginPath(); g.moveTo(0, -r * 0.9); g.lineTo(r * 0.18, 0); g.lineTo(0, r * 0.9); g.lineTo(-r * 0.25, 0); g.fill(); },
  feather(g, r, c) { g.fillStyle = lit(g, r, c); g.beginPath(); g.moveTo(0, r * 0.9); g.bezierCurveTo(r * 0.55, r * 0.2, r * 0.4, -r * 0.7, 0, -r * 0.95); g.bezierCurveTo(-r * 0.4, -r * 0.7, -r * 0.55, r * 0.2, 0, r * 0.9); g.fill(); g.strokeStyle = 'rgb(120 140 190 / .6)'; g.lineWidth = r * 0.05; g.beginPath(); g.moveTo(0, r * 0.95); g.lineTo(0, -r * 0.7); g.stroke(); },
};
const shapeOf = (n, c) => sprite(n + c, 56, (g, r) => SHAPE[n](g, r * 0.92, c));
const stamp = (g, img, x, y, s, rot = 0, sx = 1) => {
  if (!rot && sx === 1) { g.drawImage(img, x - s / 2, y - s / 2, s, s); return; }
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, 1); g.drawImage(img, -s / 2, -s / 2, s, s); g.restore();
};

// ---------------- effects ----------------
// Each one gets the scene S { at(u) → point and outward direction, unit (size reference), card, add(fn) } and
// returns draw(g, t, dt). `q` is the quantity: 1 around a picture, more along a card.
function pool(max, rate, birth, paint) {
  const list = []; let due = 0;
  return (g, t, dt) => {
    due += dt * rate;
    while (due > 1) { due--; if (list.length < max) list.push({ k: 0, ...birth() }); }
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.k += dt / p.life;
      if (p.k >= 1) { list.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      paint(g, p, t);
    }
    g.globalAlpha = 1;
  };
}
const FX = {
  // soft halo hugging the outline, breathing
  glow(S, c, { a = 0.8, w = 0.34 } = {}) {
    const imgs = c.slice(0, 2).map((col) => S.halo(col, w));
    return (g, t) => imgs.forEach((im, i) => { g.globalAlpha = a * (0.62 + 0.38 * Math.sin(t * 1.5 + i * Math.PI)); g.drawImage(im, 0, 0, S.w, S.h); });
  },
  flame(S, c, { q = 1, h = 1 } = {}) {
    const ramp = [mix(c[0], '#fff6c8', 0.75), c[0], c[1] || c[0], c[2] || mix(c[0], '#000000', 0.4)].map(softOf);
    return pool(230 * S.q, 170 * q * S.q, () => {
      const p = S.at(Math.random());
      const up = rnd(0.9, 2.1) * h;
      return { x: p.x + p.nx * rnd(-2, 3), y: p.y + p.ny * rnd(-2, 3), vx: p.nx * S.unit * 0.5 + rnd(-8, 8), vy: p.ny * S.unit * 0.4 - S.unit * up, life: rnd(0.5, 1.05), s: S.unit * rnd(0.8, 1.6), ph: rnd(0, 6) };
    }, (g, p, t) => {
      g.globalAlpha = (1 - p.k) * 0.72;
      stamp(g, ramp[Math.min(3, Math.floor(p.k * 4.2))], p.x + Math.sin(t * 9 + p.ph) * p.k * 5, p.y, p.s * (1.05 - p.k * 0.75));
    });
  },
  // jagged arcs of electricity, redrawn many times a second
  electric(S, c, { n = 3 } = {}) {
    let arcs = []; let next = 0;
    const make = () => {
      const u = Math.random(); const len = rnd(0.07, 0.2) / Math.sqrt(S.q); const m = 14; const pts = [];
      for (let i = 0; i <= m; i++) { const p = S.at(u + (len * i) / m); const o = (i === 0 || i === m ? 0 : rnd(-1, 1.6)) * S.unit * 0.34; pts.push([p.x + p.nx * o, p.y + p.ny * o]); }
      const e = S.at(u + len * 0.6); const fork = [[pts[8][0], pts[8][1]]];
      for (let i = 1; i < 5; i++) fork.push([pts[8][0] + e.nx * i * S.unit * 0.26 + rnd(-4, 4), pts[8][1] + e.ny * i * S.unit * 0.26 + rnd(-4, 4)]);
      return { pts, fork: Math.random() < 0.6 ? fork : null, c: pick(c), born: 0 };
    };
    const path = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    return (g, t) => {
      if (t > next) { arcs = Array.from({ length: Math.round(n * S.q) }, make); next = t + rnd(0.05, 0.13); }
      g.lineJoin = 'round'; g.lineCap = 'round';
      for (const a of arcs) for (const [w, al, col] of [[9, 0.13, a.c], [3.6, 0.5, a.c], [1.3, 1, '#ffffff']]) {
        g.globalAlpha = al * rnd(0.6, 1); g.strokeStyle = col; g.lineWidth = w; path(g, a.pts);
        if (a.fork) { g.lineWidth = w * 0.6; path(g, a.fork); }
      }
      g.globalAlpha = 1;
    };
  },
  // comets running along the outline
  orbit(S, c, { n = 2, v = 0.16, len = 0.24, s = 1, off = 0 } = {}) {
    const m = 34;
    return (g, t) => {
      for (let i = 0; i < n; i++) {
        const img = glowOf(c[i % c.length]);
        const head = t * v + i / n;
        for (let k = m; k >= 0; k--) {
          const p = S.at(head - (len * k) / m); const f = 1 - k / m;
          g.globalAlpha = f * f * 0.85;
          stamp(g, img, p.x + p.nx * off * S.unit, p.y + p.ny * off * S.unit, S.unit * s * (0.12 + f * f * 0.62));
        }
      }
      g.globalAlpha = 1;
    };
  },
  // flowing lines of energy
  plasma(S, c, { n = 3, amp = 0.32, w = 1.5 } = {}) {
    return (g, t) => {
      g.lineJoin = 'round';
      for (let i = 0; i < n; i++) {
        g.beginPath();
        const waves = Math.round((5 + i * 2) * (S.card ? 2.4 : 1));
        for (let k = 0; k <= 180; k++) {
          const u = k / 180; const p = S.at(u);
          const o = S.unit * amp * (0.5 + Math.sin(u * TAU * waves + t * (1.7 + i * 0.6)) * 0.6 + Math.sin(u * TAU * (waves + 3) - t * 2.3) * 0.5);
          if (k) g.lineTo(p.x + p.nx * o, p.y + p.ny * o); else g.moveTo(p.x + p.nx * o, p.y + p.ny * o);
        }
        g.closePath();
        const col = c[i % c.length];
        for (const [lw, a, cc] of [[w * 6, 0.1, col], [w * 2.4, 0.32, col], [w, n > 3 ? 0.6 : 0.9, mix(col, '#ffffff', n > 3 ? 0.1 : 0.45)]]) { g.lineWidth = lw; g.globalAlpha = a; g.strokeStyle = cc; g.stroke(); }
      }
      g.globalAlpha = 1;
    };
  },
  // bars dancing like a sound spectrum
  eq(S, c) {
    const n = Math.round(76 * Math.sqrt(S.q) * (S.card ? 1.6 : 1));
    return (g, t) => {
      g.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const u = i / n; const p = S.at(u);
        const beat = 0.55 + 0.45 * Math.max(0, Math.sin(t * 5.2)) ** 3;
        const v = Math.abs(Math.sin(i * 1.7 + t * 4.1) * 0.5 + Math.sin(i * 0.63 - t * 3.3) * 0.35 + Math.sin(i * 2.9 + t * 6.7) * 0.3) * beat;
        const o = S.unit * 0.18; const l = S.unit * (0.1 + v * 1.05);
        const col = c[Math.floor(u * c.length * 2) % c.length];
        for (const [w, a, cc] of [[S.unit * 0.26, 0.16, col], [S.unit * 0.09, 0.95, mix(col, '#ffffff', 0.25)]]) {
          g.globalAlpha = a; g.strokeStyle = cc; g.lineWidth = w;
          g.beginPath(); g.moveTo(p.x + p.nx * o, p.y + p.ny * o); g.lineTo(p.x + p.nx * (o + l), p.y + p.ny * (o + l)); g.stroke();
        }
      }
      g.globalAlpha = 1;
    };
  },
  // beams of light turning behind the picture
  rays(S, c, { n = 12, a = 0.5, len = 2.1 } = {}) {
    const R = S.r * len;
    const beam = c.map((col) => { const d = S.g.createRadialGradient(0, 0, S.r * 0.8, 0, 0, R); d.addColorStop(0, rgba(col, 0.75)); d.addColorStop(0.5, rgba(col, 0.22)); d.addColorStop(1, rgba(col, 0)); return d; });
    return (g, t) => {
      for (const [dir, m, w] of [[1, n, 0.09], [-0.6, Math.round(n * 0.6), 0.16]]) {
        g.save(); g.translate(S.cx, S.cy); g.rotate(t * 0.16 * dir);
        for (let i = 0; i < m; i++) {
          g.rotate(TAU / m);
          g.globalAlpha = a * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1)); g.fillStyle = beam[i % beam.length];
          g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(-w) * R, -Math.cos(w) * R); g.lineTo(Math.sin(w) * R, -Math.cos(w) * R); g.fill();
        }
        g.restore();
      }
      g.globalAlpha = 1;
    };
  },
  // rings of light expanding outward
  pulse(S, c, { every = 1.8, n = 2 } = {}) {
    return (g, t) => {
      for (let i = 0; i < n; i++) {
        const k = (t / every + i / n) % 1; const o = S.unit * 1.5 * k;
        g.beginPath();
        for (let j = 0; j <= 120; j++) { const p = S.at(j / 120); if (j) g.lineTo(p.x + p.nx * o, p.y + p.ny * o); else g.moveTo(p.x + p.nx * o, p.y + p.ny * o); }
        g.closePath();
        g.strokeStyle = c[i % c.length];
        for (const [w, a] of [[7, 0.16], [1.8, 0.8]]) { g.lineWidth = w * (1 - k * 0.6); g.globalAlpha = a * (1 - k) ** 1.6; g.stroke(); }
      }
      g.globalAlpha = 1;
    };
  },
  dust(S, c, { q = 1, s = 1, v = 1 } = {}) {
    const imgs = c.map(glowOf);
    return pool(90 * S.q, 24 * q * S.q, () => {
      const p = S.at(Math.random());
      return { x: p.x + p.nx * rnd(-2, S.unit * 0.8), y: p.y + p.ny * rnd(-2, S.unit * 0.8), vx: p.nx * S.unit * 0.35 * v + rnd(-6, 6) * v, vy: p.ny * S.unit * 0.3 * v - rnd(2, 14) * v, life: rnd(1.1, 2.6) / v ** 0.5, s: S.unit * rnd(0.14, 0.46) * s, ph: rnd(0, 6), im: pick(imgs) };
    }, (g, p, t) => { g.globalAlpha = Math.sin(p.k * Math.PI) * (0.55 + 0.45 * Math.sin(t * 7 + p.ph)); stamp(g, p.im, p.x, p.y, p.s); });
  },
  // small hot sparks thrown out and falling back
  sparks(S, c, { q = 1 } = {}) {
    const imgs = c.map(glowOf);
    return pool(80 * S.q, 34 * q * S.q, () => {
      const p = S.at(Math.random()); const f = rnd(1.4, 3.4) * S.unit;
      return { x: p.x, y: p.y, vx: p.nx * f + rnd(-20, 20), vy: p.ny * f - rnd(0, 30), life: rnd(0.35, 0.85), im: pick(imgs) };
    }, (g, p) => {
      p.vy += 2.4; const sp = Math.hypot(p.vx, p.vy) || 1;
      g.globalAlpha = 1 - p.k;
      for (let i = 0; i < 4; i++) stamp(g, p.im, p.x - (p.vx / sp) * i * 2.4, p.y - (p.vy / sp) * i * 2.4, S.unit * 0.2 * (1 - i * 0.2) * (1 - p.k * 0.5));
    });
  },
  mist(S, c, { q = 1, up = 0.3, a = 0.2 } = {}) {
    const imgs = c.map(softOf);
    return pool(50 * S.q, 14 * q * S.q, () => {
      const p = S.at(Math.random());
      return { x: p.x + p.nx * 4, y: p.y + p.ny * 4, vx: p.nx * S.unit * 0.22 + rnd(-5, 5), vy: p.ny * S.unit * 0.16 - S.unit * up, life: rnd(1.8, 3.4), s: S.unit * rnd(1.3, 2.5), im: pick(imgs) };
    }, (g, p) => { g.globalAlpha = Math.sin(p.k * Math.PI) * a; stamp(g, p.im, p.x, p.y, p.s * (0.7 + p.k * 0.7)); });
  },
  // shapes leaving the frame: way = 1 falls, -1 rises, 0 flies outward
  shapes(S, c, { k = 'petal', way = 1, q = 1, s = 1 } = {}) {
    const imgs = c.map((col) => shapeOf(k, col));
    const flat = k === 'bubble' || k === 'note' || k === 'heart' || k === 'flake' || k === 'star' || k === 'pixel';
    return pool(34 * S.q, 8 * q * S.q, () => {
      let p = S.at(Math.random());
      if (way > 0 && p.ny > 0.3 && Math.random() < 0.7) p = S.at(Math.random());
      const out = way ? 0.45 : 1.3;
      return { x: p.x + p.nx * 3, y: p.y + p.ny * 3, vx: p.nx * S.unit * out + rnd(-7, 7), vy: p.ny * S.unit * out + way * S.unit * rnd(0.35, 0.8), life: rnd(1.5, 3), s: S.unit * rnd(0.42, 0.85) * s, r: rnd(0, 6), vr: rnd(-2, 2), ph: rnd(0, 6), im: pick(imgs) };
    }, (g, p, t) => {
      g.globalAlpha = Math.min(1, p.k * 6, (1 - p.k) * 2.4);
      const rot = k === 'note' || k === 'heart' ? Math.sin(t * 2 + p.ph) * 0.4 : k === 'bubble' ? 0 : p.r + p.vr * p.k * 2;
      stamp(g, p.im, p.x + Math.sin(t * 1.8 + p.ph) * 4, p.y, p.s, rot, flat ? 1 : Math.cos(t * 2.6 + p.ph) || 0.05);
    });
  },
  // shapes turning around: behind, then in front
  swirl(S, c, { k = 'petal', n = 8, s = 1, v = 0.5, tilt = -0.35 } = {}) {
    const items = Array.from({ length: Math.round(n * (S.card ? 2 : 1)) }, (_, i) => ({ a: i / n, o: rnd(-0.25, 0.35), s: rnd(0.55, 0.95) * s, im: shapeOf(k, c[i % c.length]), gl: softOf(c[i % c.length]), ph: rnd(0, 6) }));
    const place = (it, t) => {
      if (S.card) { const p = S.at(it.a / 2 + t * v * 0.09); const o = S.unit * (0.2 + 0.5 * Math.sin(t * 1.4 + it.ph)); return [p.x + p.nx * o, p.y + p.ny * o, 1]; }
      const a = it.a * TAU + t * v; const x = Math.cos(a) * S.r * (1.42 + it.o * 0.4); const y = Math.sin(a) * S.r * (0.44 + it.o * 0.3);
      return [S.cx + x * Math.cos(tilt) - y * Math.sin(tilt), S.cy + x * Math.sin(tilt) + y * Math.cos(tilt), Math.sin(a)];
    };
    const paint = (front) => (g, t) => {
      for (const it of items) {
        const [x, y, z] = place(it, t);
        if ((z > 0) !== front) continue;
        const d = S.card ? 0.9 : 0.72 + z * 0.3;
        g.globalAlpha = 0.35 * d; stamp(g, it.gl, x, y, S.unit * it.s * d * 1.9);
        g.globalAlpha = 0.45 + 0.55 * d; stamp(g, it.im, x, y, S.unit * it.s * d, t * 1.1 + it.ph, k === 'star' || k === 'flake' ? 1 : Math.cos(t * 1.7 + it.ph) || 0.05);
      }
      g.globalAlpha = 1;
    };
    const back = paint(false); back.front = paint(true); back.normal = true;
    return back;
  },
};
const NORMAL = new Set(['shapes', 'mist']); // painted as matter; the others add light

// ---------------- what each frame does ----------------
const GOLD = ['#ffc83d', '#fff0b3', '#ff9d2e']; const ALL = ['#ff5c7a', '#ffc83d', '#5fe08a', '#4cc3ff', '#b18cff'];
const PINK = ['#ff8fbd', '#ffc1d6', '#ff5c9a'];
export const AVATAR = {
  sakura: [PINK, ['glow'], ['swirl', { n: 9 }], ['shapes', { q: 0.9 }], ['dust', { q: 0.6 }]],
  roses: [['#ff2f5e', '#ff7a95', '#c4123f'], ['glow'], ['shapes', { q: 1.1 }], ['swirl', { n: 5, v: 0.35 }], ['dust', { q: 0.7 }, GOLD]],
  laurel: [GOLD, ['rays'], ['glow'], ['dust', { q: 1.1 }], ['orbit', { n: 1, v: 0.12 }]],
  crown: [GOLD, ['rays', { a: 0.65, n: 14 }], ['glow'], ['dust', { q: 1.3 }], ['orbit', { n: 2 }]],
  cat: [['#ff8fbd', '#c58bff'], ['glow'], ['shapes', { k: 'heart', way: -1, q: 0.8 }], ['swirl', { k: 'star', n: 6, s: 0.8 }]],
  demon: [['#ff2a3d', '#b3001e', '#3d0010'], ['flame', { h: 1.2 }], ['sparks', { q: 0.7 }, ['#ff7a3d', '#ff2a3d']], ['mist', { a: 0.16 }, ['#5e0a1c']]],
  angel: [['#ffe9a8', '#ffffff', '#bcd8ff'], ['rays', { n: 16, a: 0.6 }], ['glow'], ['shapes', { k: 'feather', q: 0.7, s: 1.15 }, ['#ffffff', '#e3ecff']], ['dust']],
  fire: [['#ff8a1f', '#ff4a12', '#8f1400'], ['flame', { q: 1.7, h: 1.45 }], ['sparks', { q: 1.1 }], ['glow', { a: 0.7 }]],
  ice: [['#7fdcff', '#d8f6ff', '#4a9dff'], ['mist', { a: 0.24 }], ['glow'], ['shapes', { k: 'flake', way: 0, q: 0.7 }], ['dust']],
  night: [['#8f9bff', '#ffe9a8', '#c4b5ff'], ['glow'], ['swirl', { k: 'star', n: 9, s: 0.9 }], ['orbit', { n: 1, v: 0.1 }], ['dust']],
  orbit: [['#a78bfa', '#ff9d5c', '#7ad7ff'], ['glow'], ['orbit', { n: 3, v: 0.13 }], ['dust', { q: 1.2 }], ['mist', { a: 0.14 }]],
  hud: [['#5ef1ff', '#2a9dff'], ['pulse'], ['orbit', { n: 3, v: 0.24, len: 0.14 }], ['glow', { a: 0.6 }], ['shapes', { k: 'pixel', way: 0, q: 0.8, s: 0.5 }]],
  headset: [['#8b5cf6', '#4cc3ff', '#ff5cc8'], ['eq'], ['glow'], ['shapes', { k: 'note', way: -1, q: 0.5 }]],
  butterflies: [['#8ad7ff', '#ffb3e6', '#a8f0a0'], ['glow', { a: 0.6 }], ['dust', { q: 1.8 }], ['swirl', { n: 5, v: 0.35 }, ['#a8f0a0', '#ffb3e6']]],
  pixel: [['#5dff8b', '#1fd1a0', '#ff4d6d'], ['glow'], ['shapes', { k: 'pixel', way: 0, q: 2, s: 0.7 }], ['orbit', { n: 2, v: 0.2 }]],
  hearts: [['#ff4d85', '#ff9cc0'], ['glow'], ['shapes', { k: 'heart', way: -1, q: 1.6 }], ['pulse', { every: 1.5 }]],
  santa: [['#ff4a5a', '#ffd23f', '#6bff95'], ['glow'], ['shapes', { k: 'flake', q: 1.5, s: 0.8 }, ['#dff2ff']], ['dust', { q: 1.2 }, ALL]],
  pumpkin: [['#ff8a1f', '#ff5a00', '#5a1f8a'], ['flame', { q: 0.8, h: 0.9 }], ['mist', { a: 0.26 }, ['#7a3dd1']], ['sparks', { q: 0.5 }]],
  bunny: [['#ffb3d9', '#ffffff', '#ffe08a'], ['glow'], ['shapes', { q: 1.1 }], ['swirl', { k: 'heart', n: 5, s: 0.7 }], ['dust']],
  bubbles: [['#6fd6ff', '#b5ecff', '#b18cff'], ['glow', { a: 0.6 }], ['shapes', { k: 'bubble', way: -1, q: 2.2, s: 1.15 }], ['dust', { q: 0.5 }]],
  bolts: [['#ffe14d', '#fff6b0', '#ffb300'], ['electric', { n: 5 }], ['glow'], ['sparks', { q: 0.8 }]],
  neon: [['#ff3df0', '#3dd9ff'], ['plasma', { n: 3 }], ['glow', { a: 1, w: 0.5 }], ['orbit', { n: 2, v: 0.3 }]],
  camera: [['#ff4d4d', '#ffffff'], ['pulse', { every: 2.6, n: 1 }, ['#ffffff']], ['orbit', { n: 1, v: 0.3 }], ['glow', { a: 0.6 }]],
  rainbow: [ALL, ['plasma', { n: 5, amp: 0.4 }], ['dust', { q: 1.3 }], ['glow', { a: 0.5 }]],
  snowflakes: [['#bfe9ff', '#ffffff'], ['mist', { a: 0.18 }], ['shapes', { k: 'flake', q: 1.8 }], ['swirl', { k: 'flake', n: 7 }], ['dust', { q: 0.7 }]],
  music: [['#ff5cc8', '#7c5cff', '#4cc3ff'], ['eq'], ['shapes', { k: 'note', way: -1, q: 1.2, s: 1.15 }], ['glow']],
  autumn: [['#ff8a2f', '#ffbf3d', '#c4421a'], ['glow'], ['shapes', { k: 'leaf', q: 1.5, s: 1.1 }], ['swirl', { k: 'leaf', n: 7 }], ['dust', { q: 0.6 }, GOLD]],
  confetti: [ALL, ['shapes', { k: 'strip', way: 0, q: 3.4, s: 0.8 }], ['sparks', { q: 0.8 }], ['glow', { a: 0.5 }]],
  fireflies: [['#d8ff6a', '#8fff5a'], ['dust', { q: 1.1, s: 1.7, v: 0.45 }], ['mist', { a: 0.15 }, ['#2f8a4a']], ['glow', { a: 0.4 }]],
  comet: [['#7fc8ff', '#ffffff', '#b18cff'], ['orbit', { n: 2, v: 0.2, len: 0.42, s: 1.6 }], ['dust', { q: 1.4 }], ['glow', { a: 0.5 }]],
  ocean: [['#2fb4f0', '#8fe8ff', '#1a6fd0'], ['plasma', { n: 3, amp: 0.3 }], ['shapes', { k: 'bubble', way: -1, q: 1.5 }], ['mist', { a: 0.18 }]],
  lemon: [['#ffe14d', '#fff7b0', '#b7f04a'], ['glow'], ['shapes', { k: 'bubble', way: -1, q: 1.3, s: 0.8 }], ['dust', { q: 1 }]],
  candy: [['#ff5c9a', '#6fd6ff', '#ffe14d'], ['glow'], ['swirl', { k: 'heart', n: 6, s: 0.8 }], ['shapes', { k: 'strip', q: 1.6, s: 0.7 }], ['dust', { q: 0.7 }]],
  lavender: [['#a68bf0', '#d9ccff', '#7a5cd6'], ['glow'], ['shapes', { q: 1.4, s: 0.8 }], ['mist', { a: 0.16 }], ['dust', { q: 0.8 }]],
  royal: [['#ffc83d', '#c43dff', '#ff5c9a'], ['rays', { n: 14 }], ['swirl', { k: 'gem', n: 7 }], ['glow'], ['dust', { q: 1 }, GOLD]],
  crosshair: [['#ff3b3b', '#ff9a7a'], ['pulse', { every: 1.2 }], ['orbit', { n: 4, v: 0.2, len: 0.1 }], ['glow', { a: 0.6 }]],
  coffee: [['#ffd9a8', '#c98a55'], ['mist', { a: 0.3, up: 0.9, q: 1.4 }, ['#fff4e3', '#e8c9a0']], ['glow', { a: 0.6 }], ['dust', { q: 0.5 }]],
  forest: [['#6fe08a', '#d8ff6a', '#2f8a4a'], ['mist', { a: 0.2 }], ['dust', { s: 1.5, v: 0.5 }], ['shapes', { k: 'leaf', q: 0.8, s: 0.8 }], ['glow', { a: 0.5 }]],
  film: [['#fff3cf', '#ffd23f'], ['rays', { n: 7, a: 0.55 }], ['glow', { a: 0.5 }], ['dust', { q: 0.8 }]],
  gamepad: [['#7c5cff', '#5dff8b', '#ff4d6d', '#4cc3ff'], ['plasma', { n: 2, amp: 0.26 }], ['shapes', { k: 'pixel', way: 0, q: 1.5, s: 0.7 }], ['glow']],
  gears: [['#ffb347', '#ffe2a0', '#ff7a1f'], ['sparks', { q: 1.8 }], ['glow', { a: 0.7 }], ['mist', { a: 0.12, up: 0.7 }, ['#cfc3b0']]],
  dragon: [['#3dffa0', '#12b877', '#04472f'], ['flame', { q: 1.3, h: 1.2 }], ['sparks', { q: 0.7 }], ['glow', { a: 0.6 }]],
  wizard: [['#8f6bff', '#ffe08a', '#5cd6ff'], ['swirl', { k: 'star', n: 8 }], ['electric', { n: 1.5 }, ['#8f6bff']], ['dust', { q: 1.3 }], ['glow']],
  fox: [['#4fc3ff', '#2a7dff', '#0a2a6e'], ['flame', { q: 0.9 }], ['dust', { q: 0.9 }, ['#bfe9ff', '#ffb066']], ['glow', { a: 0.6 }, ['#ff9a4d']]],
  bear: [['#ffb98a', '#ff7a95'], ['glow'], ['shapes', { k: 'heart', way: -1, q: 1.1 }], ['dust', { q: 0.8 }, GOLD]],
  ghosts: [['#b9b0ff', '#7a5cff', '#e6e1ff'], ['mist', { a: 0.34, q: 1.6 }], ['dust', { q: 0.9 }], ['glow', { a: 0.6 }]],
};
export const CARD = {
  deco: [GOLD, ['glow', { w: 0.6 }], ['orbit', { n: 2, v: 0.08, len: 0.2, s: 1.2 }], ['dust', { q: 0.8 }]],
  hud: [['#5ef1ff', '#2a9dff'], ['plasma', { n: 2, amp: 0.16 }], ['orbit', { n: 4, v: 0.12, len: 0.09 }], ['pulse', { every: 2.6 }]],
  sakura: [PINK, ['glow', { w: 0.6 }], ['shapes', { q: 1.4 }], ['swirl', { n: 8, v: 0.5 }], ['dust', { q: 0.5 }]],
  roses: [['#ff2f5e', '#ff7a95', '#c4123f'], ['glow', { w: 0.6 }], ['shapes', { q: 1.3 }], ['dust', { q: 0.7 }, GOLD]],
  frost: [['#7fdcff', '#d8f6ff', '#4a9dff'], ['mist', { a: 0.26, q: 1.3 }], ['glow', { w: 0.7 }], ['shapes', { k: 'flake', way: 0, q: 0.7 }], ['dust', { q: 0.8 }]],
  pixel: [['#5dff8b', '#1fd1a0', '#ff4d6d'], ['glow'], ['shapes', { k: 'pixel', way: 0, q: 2.2, s: 0.7 }], ['orbit', { n: 2, v: 0.12, len: 0.12 }]],
  stars: [['#ffe9a8', '#ffffff', '#b9b0ff'], ['glow', { a: 0.6 }], ['orbit', { n: 2, v: 0.07, len: 0.18 }], ['swirl', { k: 'star', n: 9, s: 0.9 }], ['dust', { q: 1.2 }]],
  hearts: [['#ff4d85', '#ff9cc0'], ['glow', { w: 0.6 }], ['shapes', { k: 'heart', way: -1, q: 1.6 }], ['pulse', { every: 2 }]],
  bolts: [['#ffe14d', '#fff6b0', '#ffb300'], ['electric', { n: 4 }], ['glow', { w: 0.6 }], ['sparks', { q: 0.7 }]],
  tape: [['#fff3cf', '#ffd9a8'], ['glow', { a: 0.5 }], ['dust', { q: 0.7 }]],
  notes: [['#ff5cc8', '#7c5cff', '#4cc3ff'], ['eq'], ['shapes', { k: 'note', way: -1, q: 0.9 }], ['glow', { a: 0.6 }]],
  rainbow: [ALL, ['plasma', { n: 5, amp: 0.3 }], ['dust', { q: 1 }]],
  autumn: [['#ff8a2f', '#ffbf3d', '#c4421a'], ['glow', { w: 0.6 }], ['shapes', { k: 'leaf', q: 1.6, s: 1.1 }], ['dust', { q: 0.5 }, GOLD]],
  snow: [['#bfe9ff', '#ffffff'], ['mist', { a: 0.2 }], ['shapes', { k: 'flake', q: 2 }], ['glow', { a: 0.6 }]],
  ocean: [['#2fb4f0', '#8fe8ff', '#1a6fd0'], ['plasma', { n: 3, amp: 0.28 }], ['shapes', { k: 'bubble', way: -1, q: 1.8 }], ['mist', { a: 0.16 }]],
  fire: [['#ff8a1f', '#ff4a12', '#8f1400'], ['flame', { q: 1.3, h: 1.5 }], ['sparks', { q: 0.8 }], ['glow', { a: 0.7, w: 0.7 }]],
  laurel: [GOLD, ['glow', { w: 0.6 }], ['dust', { q: 1.2 }], ['orbit', { n: 1, v: 0.07, len: 0.25 }]],
  candy: [['#ff5c9a', '#6fd6ff', '#ffe14d'], ['glow', { w: 0.6 }], ['shapes', { k: 'strip', q: 1.8, s: 0.7 }], ['swirl', { k: 'heart', n: 6, s: 0.8 }]],
  crosshair: [['#ff3b3b', '#ff9a7a'], ['pulse', { every: 1.8 }], ['orbit', { n: 4, v: 0.12, len: 0.07 }], ['glow', { a: 0.6 }]],
  butterflies: [['#8ad7ff', '#ffb3e6', '#a8f0a0'], ['glow', { a: 0.6 }], ['dust', { q: 1.8 }], ['swirl', { n: 6, v: 0.4 }]],
  film: [['#fff3cf', '#ffd23f'], ['glow', { a: 0.7, w: 0.7 }], ['dust', { q: 0.9 }], ['orbit', { n: 1, v: 0.08, len: 0.3 }]],
  gears: [['#ffb347', '#ffe2a0', '#ff7a1f'], ['sparks', { q: 1.4 }], ['glow', { a: 0.7 }], ['mist', { a: 0.1, up: 0.7 }, ['#cfc3b0']]],
};
// The owner's colour becomes the family of the whole effect.
const family = (c, own) => (own ? [own, mix(own, '#ffffff', 0.45), mix(own, '#000000', 0.35)] : c);

function scene(canvas, card, dpr) {
  const w = canvas.clientWidth; const h = canvas.clientHeight;
  canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
  const g = canvas.getContext('2d');
  const S = { w, h, g, card: !!card, cx: w / 2, cy: h / 2 };
  const N = 480; const tab = new Float32Array(N * 4);
  if (card) {
    const { m, radius } = card; const W = w - 2 * m; const H = h - 2 * m; const r = Math.max(2, Math.min(radius, W / 2, H / 2));
    const sides = [[m + r, m, 1, 0, W - 2 * r], [w - m, m + r, 0, 1, H - 2 * r], [w - m - r, h - m, -1, 0, W - 2 * r], [m, h - m - r, 0, -1, H - 2 * r]];
    const arc = (Math.PI / 2) * r; const total = 2 * (W + H - 4 * r) + 4 * arc;
    const centre = [[w - m - r, m + r], [w - m - r, h - m - r], [m + r, h - m - r], [m + r, m + r]];
    for (let i = 0; i < N; i++) {
      let d = (i / N) * total; let k = 0;
      for (; k < 4; k++) { if (d < sides[k][4]) break; d -= sides[k][4]; if (d < arc) { k += 4; break; } d -= arc; }
      if (k < 4) { const [x, y, dx, dy] = sides[k]; tab.set([x + dx * d, y + dy * d, dy, -dx], i * 4); } else { const a = -Math.PI / 2 + (k - 4) * (Math.PI / 2) + d / r; const [x, y] = centre[Math.min(3, k - 4)]; tab.set([x + Math.cos(a) * r, y + Math.sin(a) * r, Math.cos(a), Math.sin(a)], i * 4); }
    }
    S.unit = 25; S.q = Math.min(3.2, total / 560); S.r = Math.min(W, H) / 2;
  } else {
    S.r = (w / AVATAR_BOX / 2) * 1.05;
    for (let i = 0; i < N; i++) { const a = (i / N) * TAU - Math.PI / 2; tab.set([S.cx + Math.cos(a) * S.r, S.cy + Math.sin(a) * S.r, Math.cos(a), Math.sin(a)], i * 4); }
    S.unit = S.r * 0.4; S.q = 1;
  }
  const pt = { x: 0, y: 0, nx: 0, ny: 0 };
  S.at = (u) => { const i = Math.floor((((u % 1) + 1) % 1) * N) * 4; pt.x = tab[i]; pt.y = tab[i + 1]; pt.nx = tab[i + 2]; pt.ny = tab[i + 3]; return pt; };
  const trace = (c) => { c.beginPath(); for (let i = 0; i < N; i++) c.lineTo(tab[i * 4], tab[i * 4 + 1]); c.closePath(); };
  const layer = (draw) => { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; const cg = c.getContext('2d'); cg.setTransform(dpr, 0, 0, dpr, 0, 0); draw(cg); return c; };
  S.halo = (col, k) => layer((c) => { c.shadowColor = col; c.strokeStyle = col; for (const [b, lw] of [[k * 62, 4], [k * 34, 2.2], [k * 12, 1.4]]) { c.shadowBlur = b * dpr; c.lineWidth = lw; trace(c); c.stroke(); } });
  // What hides the inside: crisp for a picture, soft for a card so that light can lick its edge.
  S.mask = layer((c) => { c.fillStyle = '#000'; if (card) { c.shadowColor = '#000'; c.shadowBlur = 16 * dpr; c.save(); c.translate(w / 2, h / 2); c.scale(1 - 30 / w, 1 - 30 / h); c.translate(-w / 2, -h / 2); trace(c); c.restore(); c.fill(); } else { c.beginPath(); c.arc(S.cx, S.cy, S.r * 0.955, 0, 7); c.fill(); } });
  return S;
}



function build(canvas, conf, own, card, dpr, strength) {
  const S = scene(canvas, card, dpr);
  const [colors, ...list] = conf;
  const back = []; const front = [];
  for (const [name, opt, cols] of list) {
    const o = { ...opt }; if (strength < 1) { o.q = (o.q || 1) * strength; if (o.a) o.a *= 0.7; }
    const fn = FX[name](S, family(cols || colors, own), o);
    fn.normal ||= NORMAL.has(name);
    back.push(fn);
    if (fn.front) { fn.front.normal = true; front.push(fn.front); } else if (name === 'shapes' && !card) { back.pop(); front.push(fn); }
  }
  const run = (l, t, dt) => l.forEach((f) => { S.g.globalCompositeOperation = f.normal ? 'source-over' : 'lighter'; f(S.g, t, dt); });
  return (t, dt) => {
    const { g } = S;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, S.w, S.h);
    run(back, t, dt);
    if (card) run(front, t, dt);
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.drawImage(S.mask, 0, 0, S.w, S.h);
    if (!card) run(front, t, dt);
  };
}

// `card` = null for a picture, or { m, radius } for a card. Returns a function that stops everything.
export function startAura(canvas, key, { card = null, color = '', strength = 1, signal } = {}) {
  const conf = (card ? CARD : AVATAR)[key];
  if (!canvas || !conf || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  let raf = 0; let last = 0; let time = rnd(0, 20); let draw = null; let visible = true; let timer = 0;
  const make = () => { if (canvas.clientWidth > 4) draw = build(canvas, conf, color, card, dpr, strength); };
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    if (last && now - last < 12) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; time += dt;
    draw?.(time, dt);
  };
  const play = () => { cancelAnimationFrame(raf); last = 0; if (visible) raf = requestAnimationFrame(tick); };
  make(); play();
  const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(make, 150); });
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); });
  io.observe(canvas);
  const stop = () => { cancelAnimationFrame(raf); clearTimeout(timer); ro.disconnect(); io.disconnect(); canvas.remove(); };
  signal?.addEventListener('abort', stop);
  return stop;
}
// One finished picture, for the dashboard's thumbnails.
export function stillAura(canvas, key, { card = null, color = '' } = {}) {
  const conf = (card ? CARD : AVATAR)[key];
  if (!conf || canvas.clientWidth < 4) return;
  const draw = build(canvas, conf, color, card, Math.min(2, window.devicePixelRatio || 1), 1);
  for (let i = 0; i < 40; i++) draw(3 + i * 0.045, 0.045);
}
