import { FONTS } from './schema.js';
import { tr } from './i18n.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const graphemes = (s) => {
  try { return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((x) => x.segment); } catch { return Array.from(s); }
};
const noop = () => {};

// ---------------- intro ("click to enter") ----------------
export function playIntro(root, it, sig) {
  const ov = document.createElement('div');
  ov.className = `pf-intro logo-${it.style} anim-${it.anim}`;
  ov.setAttribute('role', 'button');
  ov.tabIndex = 0;
  ov.setAttribute('aria-label', `${it.mode === 'image' && it.media ? '' : it.text} ${it.hint || tr('Enter')}`.trim());
  ov.style.setProperty('--intro-blur', it.blur + 'px');
  ov.style.setProperty('--logo-color', it.color);
  ov.style.setProperty('--logo-size', `min(${it.size}px, ${Math.round(it.size / 4)}vw + 24px)`);
  ov.style.setProperty('--logo-font', FONTS[it.font].stack);

  const useImg = it.mode === 'image' && it.media;
  const chars = useImg ? [] : graphemes(it.text || '·');
  const block = Math.max(3, Math.round(it.size / 20));
  ov.style.setProperty('--len', String(Math.max(1, chars.length)));
  const logoInner = useImg
    ? `<img class="pf-logo-img" src="/m/${it.media}" alt="">`
    : `<span class="pf-logo-text">${chars.map((c) => `<span class="ch">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('')}</span>`;

  ov.innerHTML = `
    ${it.style === 'pixel' ? `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="pf-px" x="0" y="0">
      <feFlood x="${Math.floor(block / 2) - 1}" y="${Math.floor(block / 2) - 1}" width="2" height="2"/><feComposite width="${block}" height="${block}"/>
      <feTile result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/><feMorphology operator="dilate" radius="${Math.ceil(block / 2)}"/></filter></svg>` : ''}
    <div class="pf-logo" aria-hidden="true">
      ${logoInner}
      ${!useImg && it.anim === 'glitch' ? `<span class="gl gl-a">${esc(chars.join(''))}</span><span class="gl gl-b">${esc(chars.join(''))}</span>` : ''}
    </div>
    <p class="pf-hint">${esc(tr(it.hint))}</p>`;
  root.append(ov);

  const logo = ov.querySelector('.pf-logo');
  const chEls = [...ov.querySelectorAll('.ch')];
  const ease = 'cubic-bezier(.2,.75,.2,1)';
  if (reduced()) {
    logo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'both' });
  } else {
    switch (it.anim) {
      case 'blur':
        logo.animate([{ filter: 'blur(22px)', opacity: 0, letterSpacing: '.2em' }, { filter: 'blur(0)', opacity: 1, letterSpacing: 'normal' }], { duration: 1500, easing: ease, fill: 'both' });
        break;
      case 'letters':
        if (useImg) logo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: 'both' });
        chEls.forEach((c, i) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: 220 + i * 130, fill: 'both' }));
        break;
      case 'zoom':
        logo.animate([{ transform: 'scale(.78)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 2000, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
        break;
      case 'rise':
        if (useImg) logo.animate([{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, easing: ease, fill: 'both' });
        chEls.forEach((c, i) => c.animate([{ transform: 'translateY(.6em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 750, delay: 120 + i * 75, easing: 'cubic-bezier(.2,.9,.25,1.25)', fill: 'both' }));
        break;
      case 'wave':
        if (useImg) logo.animate([{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, easing: ease, fill: 'both' });
        chEls.forEach((c, i) => c.animate([{ transform: 'translateY(.9em) rotate(8deg)', opacity: 0 }, { transform: 'translateY(-.18em)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: 100 + i * 60, easing: 'ease-out', fill: 'both' }));
        break;
      case 'scatter':
        if (useImg) logo.animate([{ transform: 'scale(1.6) rotate(-12deg)', opacity: 0, filter: 'blur(10px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 1100, easing: ease, fill: 'both' });
        chEls.forEach((c, i) => {
          const dx = (Math.random() - 0.5) * 6; const dy = (Math.random() - 0.5) * 4; const r = (Math.random() - 0.5) * 140;
          c.animate([{ transform: `translate(${dx}em, ${dy}em) rotate(${r}deg)`, opacity: 0, filter: 'blur(6px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 1200, delay: i * 40, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
        });
        break;
      case 'spin':
        logo.animate([{ transform: 'perspective(600px) rotateY(-100deg) scale(.8)', opacity: 0 }, { transform: 'perspective(600px) rotateY(0) scale(1)', opacity: 1 }], { duration: 1400, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
        break;
      case 'bounce':
        logo.animate([{ transform: 'translateY(-60vh)' }, { transform: 'none', offset: 0.45, easing: 'ease-out' }, { transform: 'translateY(-34px)', offset: 0.62, easing: 'ease-in' }, { transform: 'none', offset: 0.78, easing: 'ease-out' }, { transform: 'translateY(-9px)', offset: 0.89, easing: 'ease-in' }, { transform: 'none' }], { duration: 1250, easing: 'ease-in', fill: 'both' });
        break;
      case 'flip':
      case 'drop': {
        const from = it.anim === 'flip' ? 'perspective(500px) rotateX(-95deg)' : 'translateY(-1.6em) rotate(-14deg)';
        const mid = it.anim === 'flip' ? 'perspective(500px) rotateX(18deg)' : 'translateY(.08em) rotate(3deg)';
        (useImg ? [logo] : chEls).forEach((c, i) => c.animate([{ transform: from, opacity: 0 }, { transform: mid, opacity: 1, offset: 0.65 }, { transform: it.anim === 'flip' ? 'perspective(500px) rotateX(0)' : 'none', opacity: 1 }], { duration: 850, delay: 80 + i * 70, easing: ease, fill: 'both' }));
        break;
      }
      case 'tracking': {
        const mid = (chEls.length - 1) / 2;
        if (useImg) logo.animate([{ transform: 'scale(1.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1200, easing: ease, fill: 'both' });
        chEls.forEach((c, i) => c.animate([{ transform: `translateX(${(i - mid) * 0.7}em)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1300, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }));
        break;
      }
      case 'glitch': {
        const run = () => glitch(logo, it.glitch);
        run();
        logo.parentElement.addEventListener('pointerenter', run, sig);
        break;
      }
    }
  }
  ov.querySelector('.pf-hint').animate([{ opacity: 0 }, { opacity: 0.75 }], { duration: 700, delay: reduced() ? 0 : 900, fill: 'both' });

  return new Promise((resolve) => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      ov.style.pointerEvents = 'none';
      const a = exitIntro(ov, reduced() ? 'fade' : it.exit);
      resolve();
      a.finished.then(() => ov.remove(), () => ov.remove());
    };
    ov.addEventListener('click', go, sig);
    // Enter / Space work without having to tab to the overlay first.
    document.addEventListener('keydown', (e) => {
      if (done || !ov.isConnected || e.target.closest?.('input, textarea, select, a, button:not(.pf-intro)')) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
    }, sig);
  });
}

// How the welcome screen leaves. Returns the animation that ends last.
function exitIntro(ov, mode) {
  const logo = ov.querySelector('.pf-logo');
  const f = { fill: 'forwards' };
  const quick = { ...f, duration: 220, easing: 'ease-out' };
  if (mode === 'zoom') {
    logo.animate([{ transform: 'none' }, { transform: 'scale(9)' }], { ...f, duration: 620, easing: 'cubic-bezier(.6,0,.9,.4)' });
    return ov.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { ...f, duration: 620 });
  }
  if (mode === 'up') return ov.animate([{ transform: 'none' }, { transform: 'translateY(-101%)' }], { ...f, duration: 700, easing: 'cubic-bezier(.75,0,.2,1)' });
  if (mode === 'iris') {
    logo.animate([{ opacity: 1 }, { opacity: 0 }], quick);
    ov.classList.add('iris');
    return ov.animate([{ '--iris': '0px' }, { '--iris': `${Math.ceil(Math.hypot(innerWidth, innerHeight) / 2) + 40}px` }], { ...f, duration: 800, easing: 'cubic-bezier(.6,0,.2,1)' });
  }
  if (mode === 'split') {
    logo.animate([{ opacity: 1 }, { opacity: 0 }], quick);
    ov.querySelector('.pf-hint').style.visibility = 'hidden';
    ov.classList.add('split');
    const halves = [-1, 1].map((d) => {
      const h = document.createElement('i');
      h.className = `pf-half ${d < 0 ? 'l' : 'r'}`;
      ov.append(h);
      return h.animate([{ transform: 'none' }, { transform: `translateX(${d * 101}%)` }], { ...f, duration: 750, easing: 'cubic-bezier(.75,0,.2,1)' });
    });
    return halves[1];
  }
  if (mode === 'blur') {
    logo.animate([{ filter: 'blur(0)', transform: 'none' }, { filter: 'blur(18px)', transform: 'scale(1.25)' }], { ...f, duration: 520, easing: 'ease-out' });
    return ov.animate([{ opacity: 1 }, { opacity: 0 }], { ...f, duration: 520, easing: 'ease-in' });
  }
  logo.animate([{ transform: 'none' }, { transform: 'scale(1.15)' }], quick);
  return ov.animate([{ opacity: 1 }, { opacity: 0 }], { ...quick, duration: reduced() ? 100 : 220 });
}

function glitch(logo, intensity) {
  const amp = 1.5 + intensity * 1.6;
  const n = 6 + intensity;
  const frames = (k) => Array.from({ length: n }, (_, i) => {
    const y1 = Math.random() * 80; const h = 8 + Math.random() * 30;
    return i === n - 1
      ? { transform: 'none', clipPath: 'inset(0 0 0 0)', opacity: 0 }
      : { transform: `translate(${(Math.random() - 0.5) * amp * 2 * k}px, ${(Math.random() - 0.5) * amp * 0.4}px)`, clipPath: `inset(${y1}% 0 ${Math.max(0, 100 - y1 - h)}% 0)`, opacity: 0.85 };
  });
  const dur = 260 + intensity * 55;
  logo.querySelectorAll('.gl').forEach((g, k) => g.animate(frames(k ? -1 : 1), { duration: dur, easing: 'steps(1, end)', fill: 'none' }));
  const main = logo.querySelector('.pf-logo-text, .pf-logo-img');
  main.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }, { opacity: 0.7 }, { opacity: 1 }], { duration: dur, easing: 'steps(1, end)', fill: 'both' });
}

// ---------------- card reveal after entering ----------------
// Opacity and filter are animated on the card itself, never on a parent: an ancestor with
// opacity < 1 or a filter stops the card's backdrop-filter, so the glass would flash
// transparent during the reveal. Movement (transform) can stay on the stage.
export function revealCard(root, stage, mode) {
  const layers = [...stage.querySelectorAll('.pf-card, .pf-glow, .pf-frame, .pf-cframe')];
  [stage, ...layers, ...stage.querySelectorAll('.pf-item')].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  if (mode === 'none') return Promise.resolve();
  const fade = (frames, opts) => layers.map((l) => l.animate(frames, opts));
  const done = (anims) => Promise.all(anims.map((x) => x.finished)).catch(noop);
  if (reduced()) return done(fade([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: 'backwards' }));
  const ease = 'cubic-bezier(.2,.75,.2,1)';
  switch (mode) {
    case 'fade': return done(fade([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out', fill: 'backwards' }));
    case 'slide': return done([
      stage.animate([{ transform: 'translateY(56px)' }, { transform: 'none' }], { duration: 800, easing: ease, fill: 'backwards' }),
      ...fade([{ opacity: 0 }, { opacity: 1 }], { duration: 800, easing: ease, fill: 'backwards' })]);
    case 'bounce': return done([
      stage.animate([{ transform: 'scale(.86)' }, { transform: 'scale(1.025)', offset: 0.65 }, { transform: 'scale(1)' }], { duration: 760, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }),
      ...fade([{ opacity: 0 }, { opacity: 1, offset: 0.65 }, { opacity: 1 }], { duration: 760, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' })]);
    case 'blur': return done(fade([{ opacity: 0, filter: 'blur(18px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 1000, easing: ease, fill: 'backwards' }));
    case 'stagger': {
      const items = [...stage.querySelectorAll('.pf-item')];
      return done([
        ...fade([{ opacity: 0 }, { opacity: 1 }], { duration: 350, fill: 'backwards' }),
        ...items.map((it, i) => it.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 160 + i * 90, easing: ease, fill: 'backwards' }))]);
    }
    case 'flip': return done([
      stage.animate([{ transform: 'perspective(1100px) rotateX(70deg) translateY(40px)' }, { transform: 'perspective(1100px) rotateX(-6deg)', offset: 0.7 }, { transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' }),
      ...fade([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1 }], { duration: 1100, fill: 'backwards' })]);
    case 'drop': return done([
      stage.animate([{ transform: 'translateY(-70vh)' }, { transform: 'translateY(0)', offset: 0.55, easing: 'ease-out' }, { transform: 'translateY(-26px)', offset: 0.72, easing: 'ease-in' }, { transform: 'translateY(0)', offset: 0.86, easing: 'ease-out' }, { transform: 'translateY(-7px)', offset: 0.93 }, { transform: 'none' }], { duration: 1300, easing: 'ease-in', fill: 'backwards' }),
      ...fade([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1 }], { duration: 1300, fill: 'backwards' })]);
    case 'pop': return done([
      stage.animate([{ transform: 'scale(.3)' }, { transform: 'scale(1.12)', offset: 0.55 }, { transform: 'scale(.96)', offset: 0.78 }, { transform: 'scale(1)' }], { duration: 750, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }),
      ...fade([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1 }], { duration: 750, fill: 'backwards' })]);
    case 'spin': return done([
      stage.animate([{ transform: 'rotate(-200deg) scale(.2)' }, { transform: 'rotate(8deg) scale(1.04)', offset: 0.75 }, { transform: 'none' }], { duration: 1200, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'backwards' }),
      ...fade([{ opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0)', offset: 0.6 }, { opacity: 1, filter: 'blur(0)' }], { duration: 1200, fill: 'backwards' })]);
    case 'zoomout': return done([
      stage.animate([{ transform: 'scale(1.6)' }, { transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }),
      ...fade([{ opacity: 0, filter: 'blur(14px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 1100, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' })]);
    case 'swing': {
      stage.style.transformOrigin = '50% -40px';
      return done([
        stage.animate([{ transform: 'rotate(-16deg)' }, { transform: 'rotate(9deg)', offset: 0.3 }, { transform: 'rotate(-5deg)', offset: 0.55 }, { transform: 'rotate(2deg)', offset: 0.78 }, { transform: 'none' }], { duration: 1500, easing: 'ease-in-out', fill: 'backwards' }),
        ...fade([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1 }], { duration: 1500, fill: 'backwards' })]).then(() => { stage.style.transformOrigin = ''; });
    }
    case 'unfold': return done([
      stage.animate([{ transform: 'scale(.9, .02)' }, { transform: 'scale(1, .02)', offset: 0.25 }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'backwards' }),
      ...fade([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1 }], { duration: 900, fill: 'backwards' })]);
    case 'left':
    case 'right': {
      const d = mode === 'left' ? -1 : 1;
      return done([
        stage.animate([{ transform: `perspective(1100px) translateX(${d * 60}vw) rotateY(${d * -50}deg)` }, { transform: 'perspective(1100px) translateX(0) rotateY(0)' }], { duration: 1100, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }),
        ...fade([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1 }], { duration: 1100, fill: 'backwards' })]);
    }
    case 'elastic': return done([
      stage.animate([{ transform: 'scale(.4, .4)' }, { transform: 'scale(1.14, .88)', offset: 0.35 }, { transform: 'scale(.93, 1.08)', offset: 0.52 }, { transform: 'scale(1.04, .97)', offset: 0.7 }, { transform: 'scale(.99, 1.01)', offset: 0.85 }, { transform: 'none' }], { duration: 1150, easing: 'ease-in-out', fill: 'backwards' }),
      ...fade([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1 }], { duration: 1150, fill: 'backwards' })]);
    case 'glitch': return done([
      stage.animate([[-26, 0], [18, 6], [-12, -4], [8, 0], [-4, 2], [0, 0]].map(([x, y], i) => ({ transform: `translate(${x}px, ${y}px) skewX(${x * 0.5}deg)`, easing: 'steps(1, end)', offset: i / 5 })), { duration: 620, fill: 'backwards' }),
      ...fade([0, 0.8, 0.2, 1, 0.5, 1].map((opacity, i) => ({ opacity, easing: 'steps(1, end)', offset: i / 5 })), { duration: 620, fill: 'backwards' })]);
    default: return Promise.resolve();
  }
}

// Same smoothing speed on every screen: a factor tuned at 60 Hz, adjusted to the real time between frames.
const ease60 = (t, last) => { const n = last ? Math.min(4, (t - last) / 16.67) : 1; return (f) => 1 - (1 - f) ** n; };

// ---------------- idle / pointer motion of the card ----------------
export function startMotion(root, wrap, mode, sig) {
  if (mode === 'none' || reduced()) return noop;
  if (['float', 'sway', 'breathe', 'orbit', 'pendulum', 'heartbeat', 'wobble'].includes(mode)) {
    wrap.classList.add('mo-' + mode);
    return () => wrap.classList.remove('mo-' + mode);
  }
  if (mode === 'tiltfloat') { // the stage floats (touch screens too), the card inside follows the mouse
    const stage = wrap.parentElement;
    stage.classList.add('mo-float');
    const stopTilt = startMotion(root, wrap, 'tilt', sig);
    return () => { stopTilt(); stage.classList.remove('mo-float'); };
  }
  if (!fine()) return noop; // no hover-driven motion on touch screens

  const ctrl = new AbortController();
  const o = { signal: ctrl.signal };
  sig.signal.addEventListener('abort', () => ctrl.abort());
  const s = { x: 0, y: 0, tx: 0, ty: 0, hx: 0, hy: 0, thx: 0, thy: 0 }; // x/y: tilt, hx/hy: light reflection
  let raf = 0; let lastT = 0;
  // Position of the stage (it does not tilt), measured again only after a scroll or a resize:
  // measuring at every mouse move would force the browser to lay the page out each time.
  let rect = null;
  const measure = () => (rect ||= wrap.parentElement.getBoundingClientRect());
  const stale = () => { rect = null; };
  window.addEventListener('resize', stale, o);
  root.addEventListener('scroll', stale, { ...o, capture: true, passive: true });
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(stale); ro.observe(wrap); ctrl.signal.addEventListener('abort', () => ro.disconnect()); }
  let shine = null;
  if (mode === 'tilt') {
    shine = document.createElement('div');
    shine.className = 'pf-shine';
    shine.setAttribute('aria-hidden', 'true');
    shine.innerHTML = '<i></i>';
    wrap.querySelector('.pf-card')?.append(shine);
  }
  const light = shine?.firstChild;
  const depth = {
    bg: root.querySelector('[data-depth="bg"]'),
    avatar: [...root.querySelectorAll('.pf-card [data-depth="avatar"]')],
    content: [...root.querySelectorAll('.pf-card [data-depth="content"]')],
  };

  const apply = () => {
    if (mode === 'tilt') {
      wrap.style.transform = Math.abs(s.x) + Math.abs(s.y) < 0.002 ? '' : `perspective(1000px) rotateX(${(-s.y * 7).toFixed(2)}deg) rotateY(${(s.x * 9).toFixed(2)}deg)`;
      light.style.transform = `translate(${(s.hx * 20).toFixed(2)}%, ${(s.hy * 20).toFixed(2)}%)`; // the reflection is moved, never repainted
    } else if (mode === 'parallax') {
      if (depth.bg) depth.bg.style.transform = `translate(${-s.x * 16}px, ${-s.y * 16}px) scale(1.08)`;
      depth.avatar.forEach((e) => { e.style.transform = `translate(${s.x * 10}px, ${s.y * 10}px)`; });
      depth.content.forEach((e) => { e.style.transform = `translate(${s.x * 4}px, ${s.y * 4}px)`; });
      wrap.style.transform = `translate(${s.x * 2}px, ${s.y * 2}px)`;
    } else if (mode === 'magnet') {
      wrap.style.transform = `translate(${s.x}px, ${s.y}px)`;
    }
  };
  const tick = (t) => {
    const k = ease60(t, lastT); lastT = t;
    const a = k(0.09); const b = k(0.12);
    s.x += (s.tx - s.x) * a;
    s.y += (s.ty - s.y) * a;
    s.hx += (s.thx - s.hx) * b;
    s.hy += (s.thy - s.hy) * b;
    apply();
    raf = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) + Math.abs(s.thx - s.hx) + Math.abs(s.thy - s.hy) > 0.002 ? requestAnimationFrame(tick) : 0;
    if (!raf) lastT = 0;
    if (!raf && !s.tx && !s.ty) { s.x = 0; s.y = 0; wrap.style.transform = ''; }
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  if (mode === 'tilt') wrap.classList.add('mo-tilt');
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = measure();
    if (mode === 'parallax') {
      s.tx = (e.clientX / innerWidth - 0.5) * 2; s.ty = (e.clientY / innerHeight - 0.5) * 2;
    } else if (mode === 'tilt') {
      s.thx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2 + 160)));
      s.thy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2 + 160)));
      // Over the Spotify list the card lies flat (covers and text stay sharp) but the reflection keeps following the mouse.
      const flat = e.target.closest?.('.pf-sp, .pf-spotify');
      s.tx = flat ? 0 : s.thx; s.ty = flat ? 0 : s.thy;
    } else if (mode === 'magnet') {
      const pad = 90;
      const inside = e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad;
      const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
      s.tx = inside ? Math.max(-12, Math.min(12, (e.clientX - cx) * 0.05)) : 0;
      s.ty = inside ? Math.max(-12, Math.min(12, (e.clientY - cy) * 0.05)) : 0;
    }
    kick();
  }, o);
  document.documentElement.addEventListener('pointerleave', () => { s.tx = 0; s.ty = 0; s.thx = 0; s.thy = 0; kick(); }, o);

  return () => {
    ctrl.abort();
    cancelAnimationFrame(raf);
    wrap.classList.remove('mo-tilt');
    shine?.remove();
    wrap.style.transform = '';
    if (depth.bg) depth.bg.style.transform = '';
    [...depth.avatar, ...depth.content].forEach((e) => { e.style.transform = ''; });
  };
}

// ---------------- cursor ----------------
function cursorImage(shape, color, emoji) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const dark = 'rgba(0,0,0,.75)';
  let hot = [16, 16];
  if (shape === 'arrow') {
    hot = [3, 2];
    g.beginPath(); g.moveTo(3, 2); g.lineTo(3, 24); g.lineTo(9, 18.5); g.lineTo(13.5, 28); g.lineTo(17, 26.5); g.lineTo(12.6, 17.4); g.lineTo(20.5, 17.4); g.closePath();
    g.fillStyle = color; g.strokeStyle = dark; g.lineWidth = 1.6; g.lineJoin = 'round'; g.fill(); g.stroke();
  } else if (shape === 'pixel') {
    g.fillStyle = dark;
    for (const [x, y, w, h] of [[14, 3, 4, 26], [3, 14, 26, 4]]) g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = color;
    for (const [x, y, w, h] of [[15, 4, 2, 9], [15, 19, 2, 9], [4, 15, 9, 2], [19, 15, 9, 2]]) g.fillRect(x, y, w, h);
    g.clearRect(14, 14, 4, 4);
  } else if (shape === 'glow') {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 15);
    r.addColorStop(0, color); r.addColorStop(0.25, color); r.addColorStop(0.32, color + '88'); r.addColorStop(1, color + '00');
    g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  } else if (shape === 'star') {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i - Math.PI / 2; const rad = i % 2 ? 4 : 13;
      g.lineTo(16 + Math.cos(a) * rad, 16 + Math.sin(a) * rad);
    }
    g.closePath(); g.fillStyle = color; g.strokeStyle = dark; g.lineWidth = 1.4; g.fill(); g.stroke();
  } else if (shape === 'ring') {
    g.lineWidth = 4; g.strokeStyle = dark; g.beginPath(); g.arc(16, 16, 10, 0, 7); g.stroke();
    g.lineWidth = 2; g.strokeStyle = color; g.beginPath(); g.arc(16, 16, 10, 0, 7); g.stroke();
    g.fillStyle = color; g.beginPath(); g.arc(16, 16, 1.6, 0, 7); g.fill();
  } else if (shape === 'heart') {
    hot = [16, 14];
    g.beginPath(); g.moveTo(16, 27);
    g.bezierCurveTo(4, 19, 2, 11, 7, 7); g.bezierCurveTo(11, 4, 15, 6, 16, 10);
    g.bezierCurveTo(17, 6, 21, 4, 25, 7); g.bezierCurveTo(30, 11, 28, 19, 16, 27); g.closePath();
    g.fillStyle = color; g.strokeStyle = dark; g.lineWidth = 1.5; g.fill(); g.stroke();
  } else if (shape === 'crosshair') {
    for (const [w, c] of [[4, dark], [1.8, color]]) {
      g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(16, 16, 9, 0, 7);
      g.moveTo(16, 2); g.lineTo(16, 10); g.moveTo(16, 22); g.lineTo(16, 30); g.moveTo(2, 16); g.lineTo(10, 16); g.moveTo(22, 16); g.lineTo(30, 16); g.stroke();
    }
  } else if (shape === 'diamond') {
    hot = [16, 4];
    g.beginPath(); g.moveTo(16, 3); g.lineTo(26, 16); g.lineTo(16, 29); g.lineTo(6, 16); g.closePath();
    g.fillStyle = color; g.strokeStyle = dark; g.lineWidth = 1.5; g.fill(); g.stroke();
  } else if (shape === 'dot') {
    g.fillStyle = dark; g.beginPath(); g.arc(16, 16, 5.5, 0, 7); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(16, 16, 4, 0, 7); g.fill();
  } else if (shape === 'emoji') {
    g.font = '24px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(emoji || '✦', 16, 17);
  }
  return `url(${c.toDataURL()}) ${hot[0]} ${hot[1]}`;
}

export function startCursor(root, cur, sig) {
  if (!fine()) return noop; // never on phones / touch screens
  if (cur.shape !== 'system') {
    const img = cursorImage(cur.shape, cur.color, cur.emoji);
    root.style.setProperty('--cur', `${img}, auto`);
    root.style.setProperty('--cur-link', `${img}, pointer`);
  }
  if (cur.fx === 'none' || reduced()) return noop;

  const ctrl = new AbortController();
  const o = { signal: ctrl.signal, passive: true };
  sig.signal.addEventListener('abort', () => ctrl.abort());
  let raf = 0; let lastT = 0;

  if (cur.fx === 'morph') {
    const f = document.createElement('div');
    f.className = 'pf-follow';
    f.style.setProperty('--c', cur.color);
    root.append(f);
    const s = { x: -100, y: -100, tx: -100, ty: -100 };
    const tick = (t) => {
      const a = ease60(t, lastT)(0.25); lastT = t;
      s.x += (s.tx - s.x) * a; s.y += (s.ty - s.y) * a;
      f.style.transform = `translate(${s.x}px, ${s.y}px)`;
      raf = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > 0.1 ? requestAnimationFrame(tick) : 0;
      if (!raf) lastT = 0;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      s.tx = e.clientX; s.ty = e.clientY;
      f.classList.add('on');
      f.classList.toggle('hot', !!e.target.closest?.('a, button, [role="button"], summary, input'));
      if (!raf) raf = requestAnimationFrame(tick);
    }, o);
    document.documentElement.addEventListener('pointerleave', () => f.classList.remove('on'), o);
    return () => { ctrl.abort(); cancelAnimationFrame(raf); f.remove(); };
  }

  if (cur.fx === 'spotlight') {
    const f = document.createElement('div');
    f.className = 'pf-spot';
    f.style.setProperty('--c', cur.color);
    root.append(f);
    const s = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2 };
    const tick = (t) => {
      const a = ease60(t, lastT)(0.12); lastT = t;
      s.x += (s.tx - s.x) * a; s.y += (s.ty - s.y) * a;
      f.style.transform = `translate(${s.x}px, ${s.y}px)`;
      raf = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > 0.2 ? requestAnimationFrame(tick) : 0;
      if (!raf) lastT = 0;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      s.tx = e.clientX; s.ty = e.clientY; f.classList.add('on');
      if (!raf) raf = requestAnimationFrame(tick);
    }, o);
    document.documentElement.addEventListener('pointerleave', () => f.classList.remove('on'), o);
    return () => { ctrl.abort(); cancelAnimationFrame(raf); f.remove(); };
  }

  const cv = document.createElement('canvas');
  cv.className = 'pf-fxcanvas';
  root.append(cv);
  const g = cv.getContext('2d');
  const size = () => { const d = Math.min(1.5, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
  size();
  window.addEventListener('resize', size, o);

  const items = [];
  const trail = [];
  let px = -1; let py = -1; let lastDrop = null;
  const color = cur.color;

  // elastic ribbon: a chain of points, each one pulled by the previous
  const chain = cur.fx === 'ribbon' ? Array.from({ length: 18 }, () => ({ x: 0, y: 0 })) : null;
  let chainOn = false;
  const loop = (t) => {
    const k60 = ease60(t, lastT); const dt60 = lastT ? Math.min(4, (t - lastT) / 16.67) : 1; lastT = t;
    let moving = false;
    g.clearRect(0, 0, innerWidth, innerHeight);
    if (chain && chainOn) {
      const pull = k60(0.42);
      chain[0].x += (px - chain[0].x) * k60(0.6); chain[0].y += (py - chain[0].y) * k60(0.6);
      for (let i = 1; i < chain.length; i++) { chain[i].x += (chain[i - 1].x - chain[i].x) * pull; chain[i].y += (chain[i - 1].y - chain[i].y) * pull; }
      const tail = chain[chain.length - 1];
      moving = Math.hypot(px - tail.x, py - tail.y) > 0.6;
      if (moving) {
        g.strokeStyle = color; g.lineCap = 'round';
        for (let i = 1; i < chain.length; i++) {
          const q = 1 - i / chain.length;
          g.globalAlpha = 0.15 + q * 0.6; g.lineWidth = 0.8 + q * 6;
          g.beginPath(); g.moveTo(chain[i - 1].x, chain[i - 1].y); g.lineTo(chain[i].x, chain[i].y); g.stroke();
        }
      }
    }
    if (cur.fx === 'comet') {
      for (let i = 0; i < trail.length; i++) trail[i].life -= 0.05 * dt60;
      while (trail.length && trail[0].life <= 0) trail.shift();
      g.globalCompositeOperation = 'lighter';
      for (const q of trail) {
        const r = 1 + q.life * 7;
        const grd = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 2.2);
        grd.addColorStop(0, color); grd.addColorStop(1, color + '00');
        g.globalAlpha = q.life * 0.5; g.fillStyle = grd;
        g.beginPath(); g.arc(q.x, q.y, r * 2.2, 0, 7); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    }
    if (cur.fx === 'trail') {
      for (let i = 0; i < trail.length; i++) trail[i].life -= 0.045 * dt60;
      while (trail.length && trail[0].life <= 0) trail.shift();
      if (trail.length > 1) {
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const a = trail[i - 1]; const b = trail[i];
          g.strokeStyle = color; g.globalAlpha = b.life * 0.55; g.lineWidth = 1 + b.life * 5;
          g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
        }
      }
    }
    for (let i = items.length - 1; i >= 0; i--) {
      const p = items[i];
      const k = (t - p.t0) / p.dur;
      if (k >= 1) { items.splice(i, 1); continue; }
      g.globalAlpha = (1 - k) * (p.a || 0.8);
      g.fillStyle = color; g.strokeStyle = color;
      if (p.kind === 'dot') { g.beginPath(); g.arc(p.x, p.y, 2.6 * (1 - k * 0.6), 0, 7); g.fill(); }
      if (p.kind === 'spark') {
        const x = p.x + p.vx * k * 30; const y = p.y + p.vy * k * 30 + k * k * 14; const r = 2.4 * (1 - k);
        g.beginPath(); g.moveTo(x, y - r * 2); g.lineTo(x + r * 0.6, y); g.lineTo(x, y + r * 2); g.lineTo(x - r * 0.6, y); g.closePath(); g.fill();
      }
      if (p.kind === 'bubble') {
        const x = p.x + Math.sin(k * 9 + p.ph) * 5; const y = p.y - k * 60;
        g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, p.r * (0.6 + k * 0.6), 0, 7); g.stroke();
      }
      if (p.kind === 'pixel') { const z = 6 * (1 - k * 0.5); g.fillRect(p.x - z / 2, p.y - z / 2, z, z); }
      if (p.kind === 'confetti') {
        const x = p.x + p.vx * k * 160; const y = p.y + p.vy * k * 160 + k * k * 170;
        g.save(); g.translate(x, y); g.rotate(p.rot + k * p.spin); g.fillStyle = p.col; g.fillRect(-4, -2, 8, 4); g.restore();
      }
      if (p.kind === 'glyph') {
        const x = p.x + Math.sin(k * 5 + p.ph) * 9; const y = p.y + p.vy * k;
        g.save(); g.translate(x, y); g.rotate(Math.sin(k * 4 + p.ph) * 0.4); g.font = `${p.r}px "Segoe UI Symbol", system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(p.ch, 0, 0); g.restore();
      }
      if (p.kind === 'ring') { g.lineWidth = 2 * (1 - k) + 0.5; g.beginPath(); g.arc(p.x, p.y, 4 + k * 26, 0, 7); g.stroke(); }
    }
    g.globalAlpha = 1;
    raf = items.length || trail.length || moving ? requestAnimationFrame(loop) : 0;
    if (!raf) lastT = 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now();
    if (chain && !chainOn) { chain.forEach((c) => { c.x = e.clientX; c.y = e.clientY; }); chainOn = true; }
    const set = { hearts: ['\u2665\uFE0E', '\u2661\uFE0E'], snow: ['\u2744\uFE0E', '\u2745', '\u2022'], notes: ['\u266A', '\u266B'] }[cur.fx];
    if (set && items.length < 80 && (!lastDrop || Math.hypot(e.clientX - lastDrop[0], e.clientY - lastDrop[1]) > 22)) {
      items.push({ kind: 'glyph', ch: set[Math.floor(Math.random() * set.length)], x: e.clientX, y: e.clientY, r: 11 + Math.random() * 9, ph: Math.random() * 6, vy: cur.fx === 'snow' ? 70 : -60, t0: now, dur: 1000, a: 0.9 });
      lastDrop = [e.clientX, e.clientY];
    }
    if (cur.fx === 'comet') { trail.push({ x: e.clientX, y: e.clientY, life: 1 }); if (trail.length > 30) trail.shift(); }
    if (cur.fx === 'bubbles' && Math.random() < 0.18) items.push({ kind: 'bubble', x: e.clientX, y: e.clientY, r: 3 + Math.random() * 5, ph: Math.random() * 6, t0: now, dur: 1100, a: 0.7 });
    if (cur.fx === 'pixels') {
      const gx = Math.round(e.clientX / 8) * 8; const gy = Math.round(e.clientY / 8) * 8;
      if (!lastDrop || lastDrop[0] !== gx || lastDrop[1] !== gy) { items.push({ kind: 'pixel', x: gx, y: gy, t0: now, dur: 500, a: 0.85 }); lastDrop = [gx, gy]; }
    }
    if (cur.fx === 'trail') { trail.push({ x: e.clientX, y: e.clientY, life: 1 }); if (trail.length > 40) trail.shift(); }
    if (cur.fx === 'dots') {
      if (!lastDrop || Math.hypot(e.clientX - lastDrop[0], e.clientY - lastDrop[1]) > 16) {
        items.push({ kind: 'dot', x: e.clientX, y: e.clientY, t0: now, dur: 650 }); lastDrop = [e.clientX, e.clientY];
      }
    }
    if (cur.fx === 'sparks' && px >= 0 && Math.random() < 0.35) {
      const ang = Math.random() * Math.PI * 2;
      items.push({ kind: 'spark', x: e.clientX, y: e.clientY, vx: Math.cos(ang), vy: Math.sin(ang) - 0.4, t0: now, dur: 520, a: 0.9 });
    }
    px = e.clientX; py = e.clientY;
    kick();
  }, o);
  if (cur.fx === 'confetti') {
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      const t0 = performance.now();
      for (let i = 0; i < 22; i++) {
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4; const sp = 0.5 + Math.random() * 0.7;
        items.push({ kind: 'confetti', x: e.clientX, y: e.clientY, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 14,
          col: i % 3 ? `hsl(${Math.floor(Math.random() * 360)} 90% 65%)` : color, t0, dur: 1100 + Math.random() * 400, a: 1 });
      }
      kick();
    }, o);
  }
  if (cur.fx === 'ring') {
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      items.push({ kind: 'ring', x: e.clientX, y: e.clientY, t0: performance.now(), dur: 480, a: 0.9 }); kick();
    }, o);
  }
  return () => { ctrl.abort(); cancelAnimationFrame(raf); cv.remove(); };
}
