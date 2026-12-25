import { FONTS, fontUrl, GRADIENTS, BADGES, OPTIONS, parseLyrics } from './schema.js';
import { tr, lang } from './i18n.js';
import { mountSpotify } from './spotify.js';
import { svg, linkIconHtml, APPS, BADGE_ICONS, UI, LINK_ICONS } from './icons.js';
import { playIntro, revealCard, startMotion, startCursor } from './effects.js';
import { liquidGlass } from './liquid.js';
import { startParticles, startBioFx } from './particles.js';
import { borderHtml, shineHtml, overlayHtml, avatarFxHtml, startNameDecode, startClickFx, watchFrames } from './extras.js';
import { cardFrameHtml, freezeFrames } from './frames.js';
import { startAura, CARD_MARGIN } from './aura.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const media = (k) => (k ? `/m/${k}` : '');
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
export const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const fmt = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

export function ensureFonts(names) {
  const href = fontUrl(names);
  let l = document.getElementById('pf-fonts');
  if (!l) { l = document.createElement('link'); l.id = 'pf-fonts'; l.rel = 'stylesheet'; document.head.append(l); }
  if (href && l.getAttribute('href') !== href) l.setAttribute('href', href);
}

const LINK_REL = 'noopener noreferrer nofollow ugc';

// ---------------- card pieces ----------------
// Name with its optional animation. Letter-by-letter effects wrap each character (the full name stays
// readable for screen readers through aria-label).
const LETTER_FX = new Set(['wave', 'typing', 'bounce', 'jelly', 'flip', 'focus']);
function nameHtml(p) {
  const fx = p.card.nameFx || 'none';
  const name = esc(p.name);
  if (!p.name) return '';
  if (fx === 'decode') return `<h1 class="pf-name nfx-decode" data-text="${name}" aria-label="${name}"><span aria-hidden="true">${name}</span></h1>`;
  if (!LETTER_FX.has(fx)) return `<h1 class="pf-name nfx-${fx}" data-text="${name}">${name}</h1>`;
  let letters;
  try { letters = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(p.name)].map((x) => x.segment); } catch { letters = Array.from(p.name); }
  return `<h1 class="pf-name nfx-${fx}" aria-label="${name}">${letters.map((c, i) => `<span class="nl" aria-hidden="true" style="--i:${i}">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('')}</h1>`;
}

function avatarHtml(p) {
  const src = p.avatar ? media(p.avatar) : '';
  const initial = esc(Array.from(p.name || '?')[0] || '?');
  const dot = p.status.type === 'none' ? '' : `<span class="pf-dot st-${p.status.type}" role="img" aria-label="${esc(tr(OPTIONS.status.find((x) => x[0] === p.status.type)[1]))}"></span>`;
  return avatarFxHtml(p.fx, p.card.avatarShape, `<div class="pf-avatar av-${p.card.avatarShape}" data-depth="avatar">${src
    ? `<img src="${esc(src)}" alt="" decoding="async">`
    : `<span class="pf-avatar-initial" aria-hidden="true">${initial}</span>`}</div>`, dot);
}
function badgesHtml(p) {
  if (!p.badges.length) return '';
  return `<ul class="pf-badges idle-${p.fx.idle}" aria-label="${esc(tr('Badges'))}">${p.badges.map((b, i) => {
    const label = tr(BADGES.find((x) => x[0] === b)?.[1] || b);
    return `<li class="pf-badge" style="--i:${i}" tabindex="0" data-tip="${esc(label)}" aria-label="${esc(label)}">${svg(BADGE_ICONS[b])}${p.card.badgeStyle === 'label' ? `<span>${esc(label)}</span>` : ''}</li>`;
  }).join('')}</ul>`;
}
function linkHref(l) { return esc(l.url); }
const linkLabel = (l) => l.label || (l.kind === 'app' && (APPS[l.app]?.name || l.app)) || l.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
function linksHtml(p) {
  if (!p.links.length) return '';
  const style = p.card.linksStyle;
  return `<ul class="pf-links links-${style} lfx-${p.fx.links} idle-${p.fx.idle}">${p.links.map((l, i) => {
    const label = linkLabel(l);
    return `<li style="--i:${i}"><a class="pf-link" href="${linkHref(l)}" target="_blank" rel="${LINK_REL}" ${style === 'icons' ? `data-tip="${esc(label)}" aria-label="${esc(label)}"` : ''}>
      ${linkIconHtml(l)}${style === 'buttons' ? `<span>${esc(label)}</span>` : ''}</a></li>`;
  }).join('')}</ul>`;
}
function playerHtml(p) {
  if (!p.audio.enabled || !p.audio.tracks.length) return '';
  const multi = p.audio.tracks.length > 1;
  return `<div class="pf-player" role="group" aria-label="${esc(tr('Audio player'))}">
    <div class="pf-cover" data-a="cover">${svg(LINK_ICONS.music)}</div>
    <div class="pf-meta">
      <div class="pf-tt"><span data-a="title"></span><small data-a="artist"></small></div>
      <div class="pf-seekrow"><span data-a="cur">0:00</span><input type="range" class="pf-seek" data-a="seek" min="0" max="1000" value="0" aria-label="${esc(tr('Position in the track'))}"><span data-a="dur">0:00</span></div>
    </div>
    <div class="pf-ctrls">
      ${multi ? `<button type="button" data-a="prev" aria-label="${esc(tr('Previous track'))}">${svg(UI.prev)}</button>` : ''}
      <button type="button" class="pf-play" data-a="play" aria-label="${esc(tr('Play'))}">${svg(UI.play)}</button>
      ${multi ? `<button type="button" data-a="next" aria-label="${esc(tr('Next track'))}">${svg(UI.next)}</button>` : ''}
      <button type="button" data-a="mute" aria-label="${esc(tr('Mute'))}">${svg(UI.volume)}</button>
    </div>
  </div><p class="pf-lyric" data-a="lyric" hidden></p>`;
}

// Filled by mountSpotify (track list with covers), or the official embed as a fallback.
const spotifyHtml = (p) => (p.spotify?.id ? '<div class="pf-sp-box" data-sp-box></div>' : '');

function viewsHtml(n) {
  if (typeof n !== 'number') return '';
  return `<p class="pf-views">${svg(UI.eye)}<span>${esc(tr(n === 1 ? '1 view' : `${new Intl.NumberFormat(lang()).format(n)} views`))}</span></p>`;
}

// ---- banner, status, details ----
function bannerHtml(p) {
  const b = p.banner;
  if (b.type === 'none' || (b.type === 'image' && !b.media)) return '';
  const style = b.type === 'color' ? `background:${b.a}` : b.type === 'gradient' ? `background:linear-gradient(120deg,${b.a},${b.b})` : '';
  return `<div class="pf-banner" style="${style}" aria-hidden="true">${b.type === 'image' ? `<img src="${media(b.media)}" alt="" decoding="async">` : ''}</div>`;
}
function statusHtml(p) {
  const s = p.status;
  if (!s.text && !s.emoji) return '';
  return `<p class="pf-status">${s.emoji ? `<span>${esc(s.emoji)}</span>` : ''}${esc(s.text)}</p>`;
}
function detailsHtml(p) {
  const d = p.details;
  const out = [
    d.pronouns && `<li>${esc(d.pronouns)}</li>`,
    d.location && `<li>${svg(LINK_ICONS.pin)}${esc(d.location)}</li>`,
    d.clock && `<li data-clock></li>`,
  ].filter(Boolean);
  return out.length ? `<ul class="pf-details">${out.join('')}</ul>` : '';
}
function startClock(root, p) {
  const el = root.querySelector('[data-clock]');
  if (!el) return () => {};
  const f = new Intl.DateTimeFormat(lang(), { hour: '2-digit', minute: '2-digit', timeZone: p.details.tz || undefined });
  const tick = () => { const t = f.format(new Date()); if (el.textContent !== t) el.textContent = t; };
  tick();
  const id = setInterval(tick, 5000);
  return () => clearInterval(id);
}

function cardHtml(p, views) {
  const parts = {
    status: () => statusHtml(p),
    details: () => detailsHtml(p),
    avatar: () => avatarHtml(p),
    name: () => nameHtml(p),
    badges: () => badgesHtml(p),
    bio: () => (!p.bio ? '' : p.card.bioFx === 'none' ? `<p class="pf-bio">${esc(p.bio)}</p>` : `<p class="pf-bio pf-bio-anim pf-bio-${p.card.bioFx}" aria-label="${esc(p.bio.replace(/\n+/g, ' — '))}"><span data-bio-text aria-hidden="true"></span></p>`),
    links: () => linksHtml(p),
    player: () => playerHtml(p),
    spotify: () => spotifyHtml(p),
    views: () => viewsHtml(views),
  };
  return p.card.items.filter((i) => i.on).map((i) => {
    const h = parts[i.k]();
    return h ? `<div class="pf-item pf-i-${i.k}" data-depth="${i.k === 'avatar' ? 'avatar' : 'content'}">${h}</div>` : '';
  }).join('');
}

// ---------------- sections ----------------
const SECTION_LABEL = { about: 'About', links: 'Links', gallery: 'Gallery', music: 'Music', skills: 'Skills', projects: 'Projects', faq: 'Frequently asked questions', contact: 'Contact', poll: 'Poll', quiz: 'Quiz' };

function sectionBody(s, p, polls) {
  const d = s.data;
  switch (s.type) {
    case 'about': return d.text ? `<div class="pf-prose">${esc(d.text).split(/\n{2,}/).map((x) => `<p>${x}</p>`).join('')}</div>` : '';
    case 'links': return p.links.length ? `<ul class="pf-biglinks links-${d.style}">${p.links.map((l) => {
      const label = linkLabel(l);
      return `<li><a href="${linkHref(l)}" target="_blank" rel="${LINK_REL}">${linkIconHtml(l)}<span>${esc(label)}</span>${svg(UI.external, 'ico ico-ext')}</a></li>`;
    }).join('')}</ul>` : '';
    case 'gallery': return d.items.length ? `<div class="pf-gallery">${d.items.map((i, n) => {
      const isVid = /\.(mp4|webm)$/.test(i.media);
      return `<figure>${isVid
        ? `<video src="${media(i.media)}" muted loop playsinline preload="metadata" controls></video>`
        : `<button type="button" class="pf-zoom" data-zoom="${n}" aria-label="${esc(tr('Enlarge the image'))}${i.caption ? ' : ' + esc(i.caption) : ''}"><img src="${media(i.media)}" alt="${esc(i.caption)}" loading="lazy"></button>`}
        ${i.caption ? `<figcaption>${esc(i.caption)}</figcaption>` : ''}</figure>`;
    }).join('')}</div>` : '';
    case 'music': {
      if (!p.audio.enabled || !p.audio.tracks.length) return '';
      return `<ol class="pf-tracks">${p.audio.tracks.map((t, i) => `<li><button type="button" data-track="${i}">
        ${t.cover ? `<img src="${media(t.cover)}" alt="" loading="lazy">` : `<span class="pf-tcover">${svg(LINK_ICONS.music)}</span>`}
        <span class="pf-tmeta"><strong>${esc(t.title || tr('Untitled'))}</strong><small>${esc(t.artist)}</small></span></button></li>`).join('')}</ol>
        <div class="pf-lyrics" data-a="lyrics" aria-label="${esc(tr('Lyrics'))}"></div>`;
    }
    case 'skills': return d.items.length ? `<ul class="pf-skills">${d.items.map((i) => `<li><span>${esc(i.name)}</span>
      <div class="pf-bar" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${i.level}" aria-label="${esc(i.name)}"><i style="width:${i.level}%"></i></div></li>`).join('')}</ul>` : '';
    case 'projects': return d.items.length ? `<div class="pf-projects">${d.items.map((i) => {
      const inner = `${i.media ? `<img src="${media(i.media)}" alt="" loading="lazy">` : ''}<div><h3>${esc(i.title)}</h3>${i.desc ? `<p>${esc(i.desc)}</p>` : ''}</div>`;
      return i.url ? `<a class="pf-project" href="${esc(i.url)}" target="_blank" rel="${LINK_REL}">${inner}</a>` : `<div class="pf-project">${inner}</div>`;
    }).join('')}</div>` : '';
    case 'faq': return d.items.length ? `<div class="pf-faq">${d.items.map((i) => `<details><summary>${esc(i.q)}${svg(UI.down)}</summary><p>${esc(i.a)}</p></details>`).join('')}</div>` : '';
    case 'contact': return d.items.length ? `<dl class="pf-contact">${d.items.map((i) => `<div><dt>${esc(i.label)}</dt><dd>${i.url
      ? `<a href="${esc(i.url)}" target="_blank" rel="${LINK_REL}">${esc(i.value || i.url)}</a>` : esc(i.value)}</dd></div>`).join('')}</dl>` : '';
    case 'poll': return d.question && d.options.length >= 2 ? `<div class="pf-poll" data-poll="${s.id}"><p class="pf-q">${esc(d.question)}</p><div class="pf-poll-body"></div></div>` : '';
    case 'quiz': return d.questions.length ? `<div class="pf-quiz" data-quiz="${s.id}">${d.questions.map((q, qi) => `<fieldset data-q="${qi}"><legend>${esc(q.q)}</legend>
      <div class="pf-opts">${q.options.map((o, oi) => `<button type="button" data-o="${oi}">${esc(o)}</button>`).join('')}</div></fieldset>`).join('')}
      <p class="pf-score" aria-live="polite"></p></div>` : '';
    default: return '';
  }
}
function sectionsHtml(p, polls) {
  return p.sections.filter((s) => s.on).map((s) => {
    const body = sectionBody(s, p, polls);
    if (!body) return '';
    return `<section class="pf-sec pf-sec-${s.type}" id="s-${s.id}"><h2>${esc(s.title || tr(SECTION_LABEL[s.type]))}</h2>${body}</section>`;
  }).join('');
}

function renderPoll(el, sec, state, onVote) {
  const total = state.counts.reduce((a, b) => a + b, 0);
  const body = el.querySelector('.pf-poll-body');
  if (state.voted === null || state.voted === undefined) {
    body.innerHTML = sec.data.options.map((o, i) => `<button type="button" data-vote="${i}">${esc(o)}</button>`).join('');
    body.querySelectorAll('[data-vote]').forEach((b) => b.addEventListener('click', () => onVote(+b.dataset.vote)));
  } else {
    body.innerHTML = sec.data.options.map((o, i) => {
      const pct = total ? Math.round((state.counts[i] / total) * 100) : 0;
      return `<div class="pf-res ${state.voted === i ? 'mine' : ''}"><span>${esc(o)}${state.voted === i ? ` (${esc(tr('your choice'))})` : ''}</span><b>${pct} %</b><i style="width:${pct}%"></i></div>`;
    }).join('') + `<p class="pf-poll-total">${esc(tr(`Votes: ${total}`))}</p>`;
  }
}

// ---------------- audio ----------------
function createAudio(p, root, sig) {
  const tracks = p.audio.tracks;
  if (!p.audio.enabled || !tracks.length) return null;
  const el = new Audio();
  el.preload = 'metadata';
  el.volume = p.audio.volume;
  let i = 0; let lyr = []; let last = -2;
  const q = (a) => root.querySelectorAll(`[data-a="${a}"]`);
  const set = (a, fn) => q(a).forEach(fn);

  function paintLyrics() {
    set('lyrics', (box) => {
      box.innerHTML = lyr.length ? lyr.map((l, n) => `<p data-l="${n}">${esc(l.line) || '&nbsp;'}</p>`).join('') : '';
      box.hidden = !lyr.length;
    });
  }
  function load(n, play) {
    i = (n + tracks.length) % tracks.length;
    const t = tracks[i];
    el.src = media(t.media);
    el.loop = tracks.length === 1 && p.audio.loop;
    lyr = parseLyrics(t.lyrics); last = -2;
    set('title', (e) => { e.textContent = t.title || tr('Untitled'); });
    set('artist', (e) => { e.textContent = t.artist; });
    set('cover', (e) => { e.innerHTML = t.cover ? `<img src="${media(t.cover)}" alt="">` : svg(LINK_ICONS.music); });
    set('lyric', (e) => { e.hidden = !lyr.length; e.textContent = ''; });
    root.querySelectorAll('[data-track]').forEach((b) => b.classList.toggle('on', +b.dataset.track === i));
    paintLyrics();
    if (play) el.play().catch(() => {});
  }
  const paintPlay = () => set('play', (b) => { b.innerHTML = svg(el.paused ? UI.play : UI.pause); b.setAttribute('aria-label', tr(el.paused ? 'Play' : 'Pause')); });
  el.addEventListener('play', paintPlay, sig);
  el.addEventListener('pause', paintPlay, sig);
  el.addEventListener('loadedmetadata', () => set('dur', (e) => { e.textContent = fmt(el.duration); }), sig);
  el.addEventListener('ended', () => { if (i < tracks.length - 1 || p.audio.loop) load(i + 1, true); }, sig);
  el.addEventListener('timeupdate', () => {
    set('cur', (e) => { e.textContent = fmt(el.currentTime); });
    if (el.duration) set('seek', (s) => { if (!s.matches(':active')) s.value = Math.round((el.currentTime / el.duration) * 1000); });
    if (!lyr.length) return;
    const t = el.currentTime * 1000 - (tracks[i].offset || 0);
    let n = -1;
    for (let k = 0; k < lyr.length; k++) { if (lyr[k].t <= t) n = k; else break; }
    if (n === last) return;
    last = n;
    set('lyric', (e) => { e.textContent = n >= 0 ? lyr[n].line : ''; });
    set('lyrics', (box) => {
      box.querySelectorAll('.on').forEach((x) => x.classList.remove('on'));
      const cur = box.querySelector(`[data-l="${n}"]`);
      if (cur) { cur.classList.add('on'); box.scrollTo({ top: cur.offsetTop - box.clientHeight / 2 + cur.clientHeight / 2, behavior: prefersReduced() ? 'auto' : 'smooth' }); }
    });
  }, sig);

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a], [data-track]');
    if (!b || !root.contains(b)) return;
    if (b.dataset.track !== undefined) { load(+b.dataset.track, true); return; }
    const a = b.dataset.a;
    if (a === 'play') { if (el.paused) el.play().catch(() => {}); else el.pause(); }
    if (a === 'prev') load(i - 1, !el.paused);
    if (a === 'next') load(i + 1, !el.paused);
    if (a === 'mute') { el.muted = !el.muted; b.innerHTML = svg(el.muted ? UI.mute : UI.volume); b.setAttribute('aria-label', tr(el.muted ? 'Unmute' : 'Mute')); }
  }, sig);
  root.addEventListener('input', (e) => {
    if (e.target.dataset?.a === 'seek' && el.duration) el.currentTime = (e.target.value / 1000) * el.duration;
  }, sig);

  load(0, false);
  paintPlay();
  return { play: () => el.play().catch(() => {}), stop: () => { el.pause(); el.removeAttribute('src'); el.load(); } };
}

// ---------------- mount ----------------
export function mountProfile(host, payload, opts = {}) {
  const { profile: p } = payload;
  const polls = JSON.parse(JSON.stringify(payload.polls || {}));
  const ac = new AbortController();
  const sig = { signal: ac.signal };
  const stops = [];
  const rm = prefersReduced();

  ensureFonts([p.card.font, p.intro.font]);

  const root = document.createElement('div');
  const c = p.card;
  const banner = p.banner.type !== 'none' && (p.banner.type !== 'image' || p.banner.media);
  root.className = `pf mode-${p.layout.mode} fx-${c.blurFx} shape-${c.shape} al-${c.align} sh-${c.shadow} ic-${c.iconShape} bs-${c.badgeStyle}${banner ? ' has-banner' : ''}${banner && p.banner.overlap && c.items.find((i) => i.on)?.k === 'avatar' ? ' overlap' : ''}`;
  const cs = root.style;
  const vars = { 'card-w': c.width, pad: c.pad, gap: c.gap, av: c.avatarSize, 'name-size': c.nameSize, 'name-space': c.nameSpacing, 'bio-size': c.bioSize, bw: c.borderWidth, 'icon-size': c.iconSize, 'banner-h': p.banner.height };
  for (const k in vars) cs.setProperty('--' + k, vars[k] + 'px');
  if (c.shape === 'rounded') cs.setProperty('--radius', c.radius + 'px');
  cs.setProperty('--name-case', { none: 'none', upper: 'uppercase', lower: 'lowercase' }[c.nameCase]);
  if (c.borderColor) cs.setProperty('--bc', c.borderColor);
  if (c.badgeColor) cs.setProperty('--badge', c.badgeColor);
  cs.setProperty('--accent', p.card.accent);
  cs.setProperty('--fx', p.fx.color || p.card.accent);
  let light = p.fx.quality === 'light';
  root.classList.toggle('q-light', light);
  cs.setProperty('--accent-soft', hexA(p.card.accent, 0.22));
  cs.setProperty('--text', p.card.text);
  cs.setProperty('--muted', hexA(p.card.text, 0.68));
  cs.setProperty('--line', hexA(p.card.text, 0.14));
  // Liquid glass stays see-through: the tint is kept lighter than on the other effects.
  cs.setProperty('--surface', hexA(p.card.surface, p.card.blurFx === 'liquid' ? p.card.opacity * 0.6 : p.card.opacity));
  cs.setProperty('--glass-blur', p.card.glassBlur + 'px');
  cs.setProperty('--surface-solid', hexA(p.card.surface, Math.max(0.82, p.card.opacity)));
  cs.setProperty('--font', FONTS[p.card.font].stack);
  cs.setProperty('--dim', p.bg.dim);
  const bgBlur = p.card.blurFx === 'backdrop' ? Math.max(p.bg.blur, 16) : p.bg.blur;
  cs.setProperty('--bg-blur', bgBlur + 'px');

  const [ga, gb] = p.bg.preset === 'custom' ? [p.bg.a, p.bg.b] : GRADIENTS[p.bg.preset] || [p.bg.a, p.bg.b];
  let bgInner = '';
  if (p.bg.type === 'image' && p.bg.media) bgInner = `<img src="${media(p.bg.media)}" alt="" decoding="async" fetchpriority="high">`;
  else if (p.bg.type === 'video' && p.bg.media) bgInner = `<video src="${media(p.bg.media)}" muted loop playsinline ${rm ? '' : 'autoplay'} preload="auto"></video>`;
  const bgStyle = p.bg.type === 'solid' ? `background:${p.bg.a}` : `background:linear-gradient(${p.bg.angle}deg, ${ga}, ${gb})`;

  const long = p.layout.mode === 'long';
  const secs = long ? sectionsHtml(p, polls) : '';

  root.innerHTML = `
    <div class="pf-bgwrap bgfx-${p.fx.bg}"><div class="pf-bg${p.bg.flow && p.bg.type === 'gradient' ? ' flow' : ''}" data-depth="bg" style="${bgStyle}">${bgInner}</div></div>
    ${p.bg.pattern !== 'none' ? `<div class="pf-pattern pt-${p.bg.pattern}" style="opacity:${p.bg.patternOpacity}" aria-hidden="true"></div>` : ''}
    <div class="pf-dim"></div>
    ${overlayHtml(p.fx)}
    ${p.particles.type !== 'none' && !rm ? '<canvas class="pf-particles" aria-hidden="true"></canvas>' : ''}
    ${p.card.blurFx === 'vignette' ? '<div class="pf-vignette"></div>' : ''}
    <div class="pf-scroll">
      <div class="pf-hero">
        <div class="pf-stage">
          ${p.card.blurFx === 'halo' ? '<div class="pf-glow" aria-hidden="true"></div>' : ''}
          <div class="pf-cardwrap">
            ${p.card.shape === 'slant' ? '<div class="pf-frame" aria-hidden="true"></div>' : ''}
            <article class="pf-card logo-${p.card.logoBoost || 'none'}" aria-label="${esc(p.name)}">${bannerHtml(p)}${shineHtml(p.fx)}${cardHtml(p, payload.views)}${borderHtml(p.fx)}</article>
            ${cardFrameHtml(p.fx.cardFrame, p.fx.cardFrameColor)}
          </div>
        </div>
        ${long && secs && p.layout.hint ? `<a class="pf-more" href="#pf-sections"><span>${esc(tr('Scroll down for more'))}</span>${svg(UI.down)}</a>` : ''}
      </div>
      ${secs ? `<main class="pf-sections" id="pf-sections">${secs}</main>` : ''}    </div>
    <dialog class="pf-lightbox" aria-label="${esc(tr('Enlarged image'))}"><button type="button" class="pf-lb-close" aria-label="${esc(tr('Close'))}">${svg(UI.close)}</button><img alt=""></dialog>`;
  if (p.css) { // the owner's own CSS: plain text in a <style>, remote loads stay limited by the CSP
    const st = document.createElement('style');
    st.textContent = p.css;
    root.append(st);
  }
  host.replaceChildren(root);

  stops.push(startClock(root, p));
  stops.push(mountSpotify(root.querySelector('[data-sp-box]'), p.spotify, sig, p.fx.covers));
  const parts = startParticles(root.querySelector('.pf-particles'), p.particles, ac.signal);
  stops.push(parts);
  let stopGlass = () => {};
  if (p.card.blurFx === 'liquid' && !light) stopGlass = liquidGlass(root.querySelector('.pf-card'), { blur: p.card.glassBlur });
  stops.push(() => stopGlass());
  if (light) { parts.lighten?.(); freezeFrames(root); }
  // light and particles around the frames
  let stopAuras = () => {};
  if (!light && p.fx.frameFx !== 'none') {
    const strength = p.fx.frameFx === 'soft' ? 0.5 : 1;
    const av = root.querySelector('[data-aura]'); const cv = root.querySelector('[data-aura-card]');
    const list = [
      av && startAura(av, av.dataset.aura, { color: p.fx.frameColor, strength, signal: ac.signal }),
      cv && startAura(cv, cv.dataset.auraCard, { color: p.fx.cardFrameColor, strength, signal: ac.signal, card: { m: CARD_MARGIN, radius: parseFloat(getComputedStyle(root.querySelector('.pf-card')).borderTopLeftRadius) || 0 } }),
    ];
    stopAuras = () => list.forEach((f) => f?.());
  }
  stops.push(() => stopAuras());
  stops.push(startClickFx(root, p.fx, ac.signal));
  let watching = false;
  const watch = () => {
    if (watching || rm || p.fx.quality !== 'auto') return;
    watching = true;
    stops.push(watchFrames(() => { light = true; root.classList.add('q-light'); stopGlass(); stopGlass = () => {}; stopAuras(); freezeFrames(root); parts.lighten?.(); }, ac.signal));
  };

  // Ticket notches sit right under the avatar, whatever the element order.
  if (p.card.shape === 'ticket' && 'ResizeObserver' in window) {
    const card = root.querySelector('.pf-card');
    const place = () => {
      const av = card.querySelector('.pf-i-avatar');
      card.style.setProperty('--n', `${av ? av.offsetTop + av.offsetHeight + 7 : card.offsetHeight / 2}px`);
    };
    const ro = new ResizeObserver(place);
    ro.observe(card);
    stops.push(() => ro.disconnect());
  }

  const audio = createAudio(p, root, sig);
  if (audio) stops.push(audio.stop);

  // polls
  root.querySelectorAll('[data-poll]').forEach((el) => {
    const sec = p.sections.find((s) => s.id === el.dataset.poll);
    const draw = () => renderPoll(el, sec, polls[sec.id] || { counts: sec.data.options.map(() => 0), voted: null }, async (opt) => {
      if (opts.preview) {
        const st = polls[sec.id] || { counts: sec.data.options.map(() => 0), voted: null };
        st.counts[opt] += 1; st.voted = opt; polls[sec.id] = st; draw(); return;
      }
      const failed = (text) => { el.querySelector('.pf-err')?.remove(); el.querySelector('.pf-poll-body').insertAdjacentHTML('beforeend', `<p class="pf-err" role="alert">${esc(text)}</p>`); };
      try {
        const r = await fetch(`/api/poll/${encodeURIComponent(payload.username)}/${sec.id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ option: opt }) });
        const j = await r.json();
        if (r.ok) { Object.assign(polls, j.polls); draw(); } else failed(tr(j.error || 'Could not vote.'));
      } catch { failed(tr('Vote not sent. Check your connection.')); }
    });
    draw();
  });
  // quizzes
  root.querySelectorAll('[data-quiz]').forEach((el) => {
    const sec = p.sections.find((s) => s.id === el.dataset.quiz);
    let answered = 0; let good = 0;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-o]');
      if (!b) return;
      const fs = b.closest('fieldset');
      if (fs.dataset.done) return;
      fs.dataset.done = '1';
      const q = sec.data.questions[+fs.dataset.q];
      const ok = +b.dataset.o === q.answer;
      answered++; if (ok) good++;
      b.classList.add(ok ? 'good' : 'bad');
      b.setAttribute('aria-label', `${b.textContent} : ${tr(ok ? 'correct answer' : 'wrong answer')}`);
      fs.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; if (+x.dataset.o === q.answer) x.classList.add('good'); });
      if (answered === sec.data.questions.length) el.querySelector('.pf-score').textContent = `${good} / ${answered}`;
    }, sig);
  });
  // lightbox
  const lb = root.querySelector('.pf-lightbox');
  root.addEventListener('click', (e) => {
    const z = e.target.closest('[data-zoom]');
    if (z) { lb.querySelector('img').src = z.querySelector('img').src; lb.querySelector('img').alt = z.querySelector('img').alt; lb.showModal(); }
    if (e.target === lb || e.target.closest('.pf-lb-close')) lb.close();
  }, sig);
  // "scroll for more"
  root.querySelector('.pf-more')?.addEventListener('click', (e) => {
    e.preventDefault();
    root.querySelector('#pf-sections')?.scrollIntoView({ behavior: rm ? 'auto' : 'smooth' });
  }, sig);
  // soft reveals on scroll
  if (long) {
    const secEls = root.querySelectorAll('.pf-sec');
    if (rm || !('IntersectionObserver' in window)) secEls.forEach((s) => s.classList.add('in'));
    else {
      const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12 });
      secEls.forEach((s) => io.observe(s));
      stops.push(() => io.disconnect());
    }
  }

  // cursor (fine pointers only), motion, intro, reveal
  stops.push(startCursor(root, p.cursor, sig));
  const wrap = root.querySelector('.pf-cardwrap');
  const stage = root.querySelector('.pf-stage');
  let stopMotion = () => {};
  stops.push(() => stopMotion());
  let stopBio = () => {};
  stops.push(() => stopBio());
  let stopName = () => {};
  stops.push(() => stopName());
  let run = 0;

  function enter(withSound, animate) {
    const id = ++run;
    if (withSound && audio && p.audio.autoplay) audio.play();
    parts.pause?.(false);
    stopName(); stopName = p.card.nameFx === 'decode' && !rm ? startNameDecode(root.querySelector('.nfx-decode'), ac.signal) : () => {};
    stopBio(); stopBio = p.card.bioFx === 'none' ? () => {} : startBioFx(root.querySelector('.pf-bio-anim'), p.bio, p.card.bioFx, ac.signal);
    revealCard(root, stage, animate ? p.card.reveal : 'none').then(() => {
      if (ac.signal.aborted || id !== run) return;
      stopMotion = startMotion(root, wrap, p.card.motion, sig);
      watch();
    });
  }
  // The card is out of reach (keyboard, screen readers) while the welcome screen covers it.
  const lock = (on) => { root.classList.toggle('is-locked', on); root.querySelector('.pf-scroll').inert = on; };
  function start(showIntro) {
    stopMotion(); stopMotion = () => {};
    root.querySelector('.pf-intro')?.remove();
    if (showIntro && p.intro.enabled) {
      lock(true);
      parts.pause?.(true); // the blurred welcome screen stays still: nothing to recompute behind it
      const intro = playIntro(root, p.intro, sig);
      intro.then(() => { lock(false); enter(true, true); });
    } else {
      lock(false);
      enter(false, animateReveal);
    }
  }
  let animateReveal = !opts.instant;
  start(!opts.skipIntro);

  return {
    root,
    replay() { animateReveal = true; start(true); },
    destroy() {
      ac.abort();
      stops.forEach((f) => { try { f && f(); } catch {} });
      root.remove();
    },
  };
}
