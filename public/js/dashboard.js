import { OPTIONS, FONTS, FONT_NAMES, GRADIENTS, BADGES, CARD_ITEMS, SECTION_TYPES, rid, safeUrl, fontUrl, parseSpotify, defaultProfile, sanitizeProfile } from './schema.js';
import { APPS, LINK_ICONS, BADGE_ICONS, UI, svg } from './icons.js';
import { TEMPLATES, applyTemplate, ownBackground } from './templates.js';
import { animateTitle } from './tabtitle.js';
import { PARTICLE_COLORS } from './particles.js';
import { frameThumb, cardFrameThumb } from './frames.js';
import { tr, lang, translateDom, initI18n, langSelect, LANGS } from './i18n.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (id) => document.getElementById(id);
const S = { user: null, profile: null, media: [], quota: null, panel: 'overview', device: 'desktop', updatedAt: null, undoTpl: null, snaps: null, views: { total: 0, days: [] }, open: new Set() };

// [key, label, icon, group]
// Contenu: one page per element of the card, with that element's own effects next to it.
// Apparence: one page per layer of the page, from the back (fond) to the front (curseur, onglet).
const PANELS = [
  ['overview', 'Overview', UI.home, 'General'], ['templates', 'Templates and backups', UI.layers, 'General'],
  ['profile', 'Identity', UI.user, 'Content'], ['frames', 'Frames', BADGE_ICONS.art, 'Content'], ['links', 'Links', LINK_ICONS.link, 'Content'], ['music', 'Music', LINK_ICONS.music, 'Content'],
  ['page', 'Layout', UI.page, 'Content'], ['media', 'Media', UI.image, 'Content'],
  ['intro', 'Welcome screen', UI.door, 'Look'], ['background', 'Background and particles', UI.drop, 'Look'], ['card', 'Card style', UI.card, 'Look'],
  ['motion', 'Card animations', UI.wave, 'Look'], ['effects', 'Effects', LINK_ICONS.sparkle, 'Look'], ['cursor', 'Cursor', UI.pointer, 'Look'], ['tab', 'Browser tab', UI.external, 'Look'],
  ['advanced', 'Advanced', LINK_ICONS.code, 'Settings'], ['account', 'Account', UI.cog, 'Settings'],
];
const panelLabel = (k) => PANELS.find((p) => p[0] === k)?.[1] || '';

// ---------------- api ----------------
async function api(path, opts = {}) {
  let r;
  try { r = await fetch(path, { ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } }); } catch {
    throw Object.assign(new Error('Server unreachable. Check your connection.'), { retry: true });
  }
  if (r.status === 401 && !path.startsWith('/api/account')) { location.href = '/admin'; throw new Error('Please sign in.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong.'), { retry: r.status >= 500 });
  return j;
}
function toast(text, bad = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' err' : '');
  t.setAttribute('role', 'status');
  t.textContent = text;
  document.body.append(t);
  setTimeout(() => t.remove(), 3600);
}
const fmtSize = (b) => (b >= 1e6 ? `${new Intl.NumberFormat(lang(), { maximumFractionDigits: 1 }).format(b / 1e6)} MB` : `${Math.max(b ? 1 : 0, Math.round((b || 0) / 1e3))} KB`);

// ---------------- state helpers ----------------
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
function setPath(o, p, v) { const ks = p.split('.'); const last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; }

let saveTimer; let previewTimer; let saving = false; let pendingSave = false; let saveFailed = false; let edits = 0;
function setSaveState(s, text) { const el = $('save-state'); el.dataset.s = s; el.textContent = text; }
// Undo / redo: a snapshot of the profile is kept once edits pause (typing counts as one step).
const H = { undo: [], redo: [], last: '', timer: 0 };
function commitHistory() {
  clearTimeout(H.timer);
  const now = JSON.stringify(S.profile);
  if (now === H.last) return;
  if (H.last) { H.undo.push(H.last); if (H.undo.length > 60) H.undo.shift(); }
  H.last = now;
  H.redo = [];
  paintHistory();
}
function paintHistory() {
  $('undo').disabled = !H.undo.length;
  $('redo').disabled = !H.redo.length;
}
function travel(back) {
  commitHistory();
  const from = back ? H.undo : H.redo;
  const to = back ? H.redo : H.undo;
  if (!from.length) return;
  to.push(H.last);
  H.last = from.pop();
  S.profile = JSON.parse(H.last);
  dropDeadMedia();
  H.last = JSON.stringify(S.profile);
  paintHistory();
  renderPanel();
  changed({ history: false });
  toast(back ? 'Change undone.' : 'Change redone.');
}
$('undo').addEventListener('click', () => travel(true));
$('redo').addEventListener('click', () => travel(false));
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase();
  // Inside a text field, the browser's own undo stays in charge.
  if (e.target.closest?.('input:not([type="range"]):not([type="checkbox"]):not([type="color"]), textarea')) return;
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); travel(true); }
  else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); travel(false); }
});

function changed({ rerender = false, animate = false, history = true } = {}) {
  edits++;
  if (history) { clearTimeout(H.timer); H.timer = setTimeout(commitHistory, 600); }
  if (rerender) renderPanel(); else if (S.panel === 'tab') tabDemo();
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => sendPreview(animate), animate ? 0 : 120);
  setSaveState('pending', 'Unsaved changes');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 800);
}
async function save() {
  if (saving) { pendingSave = true; return; }
  saving = true;
  const sent = edits;
  setSaveState('pending', 'Saving…');
  try {
    await api('/api/profile', { method: 'PUT', body: JSON.stringify({ profile: S.profile }) });
    if (sent === edits) setSaveState('ok', 'Saved'); // otherwise a newer change is still waiting to be sent
    S.updatedAt = Date.now();
    saveFailed = false;
  } catch (e) {
    setSaveState('error', 'Saving failed');
    // Connection or server trouble: tried again every 10 seconds and as soon as the network is back.
    if (e.retry) { clearTimeout(saveTimer); saveTimer = setTimeout(save, 10000); }
    if (!saveFailed || !e.retry) toast(e.retry ? `${tr(e.message)} ${tr('Trying again automatically.')}` : e.message, true);
    saveFailed = true;
  } finally {
    saving = false;
    if (pendingSave) { pendingSave = false; save(); }
  }
}
window.addEventListener('online', () => { if ($('save-state').dataset.s === 'error') { clearTimeout(saveTimer); save(); } });
window.addEventListener('beforeunload', (e) => { if ($('save-state').dataset.s !== 'ok') { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); clearTimeout(saveTimer); save(); } });

// ---------------- preview ----------------
const frame = $('frame');
let frameReady = false;
function previewPayload() {
  return {
    username: S.user.username,
    profile: S.profile,
    polls: {},
    views: S.profile.card.items.some((i) => i.k === 'views' && i.on) ? S.views.total : null,
  };
}
function sendPreview(animate = false) {
  if (!frameReady || !S.profile) return;
  frame.contentWindow.postMessage({ type: 'render', payload: previewPayload(), intro: S.panel === 'intro', animate }, location.origin);
}
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
  if (e.data?.type === 'preview-ready') { frameReady = true; sendPreview(true); }
});
$('replay').addEventListener('click', () => frame.contentWindow.postMessage({ type: 'replay' }, location.origin));
document.querySelectorAll('[data-device]').forEach((b) => b.addEventListener('click', () => {
  S.device = b.dataset.device;
  document.querySelectorAll('[data-device]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  $('pv-wrap').classList.toggle('phone', S.device === 'phone');
}));
$('pv-open').addEventListener('click', () => { $('preview').classList.add('open'); $('pv-close').focus(); });
const closePreview = () => { $('preview').classList.remove('open'); $('pv-open').focus(); };
$('pv-close').addEventListener('click', closePreview);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('preview').classList.contains('open')) closePreview(); });

// ---------------- small UI builders ----------------
const tiles = (path, opts, render = (v, l) => `<span>${esc(l)}</span>`) => {
  const cur = getPath(S.profile, path);
  return `<div class="tiles" role="group">${opts.map(([v, l]) => `<button type="button" class="tile" data-set="${path}" data-val="${esc(v)}" aria-pressed="${cur === v}">${render(v, l)}</button>`).join('')}</div>`;
};
const field = (label, inner, hint = '') => `<label class="field"><span>${label}</span>${inner}${hint ? `<span class="hint">${hint}</span>` : ''}</label>`;
const text = (path, attrs = '') => `<input class="input" data-bind="${path}" value="${esc(getPath(S.profile, path))}" ${attrs}>`;
const area = (path, attrs = '') => `<textarea class="textarea" data-bind="${path}" ${attrs}>${esc(getPath(S.profile, path))}</textarea>`;
const range = (path, min, max, step = 1, unit = '') => {
  const v = getPath(S.profile, path);
  return `<div class="row" style="align-items:center"><input type="range" data-bind="${path}" min="${min}" max="${max}" step="${step}" value="${v}" style="flex:1"><output class="hint" data-out="${path}" style="min-width:64px;text-align:right">${v}${unit}</output></div>`;
};
const color = (path, label) => `<label class="field" style="flex:0 0 auto"><span>${label}</span><input type="color" data-bind="${path}" value="${esc(getPath(S.profile, path))}"></label>`;
const toggle = (path, label, hint = '') => `<label class="switch"><span><span class="label">${label}</span>${hint ? `<br><span class="hint">${hint}</span>` : ''}</span><input type="checkbox" data-bind="${path}" ${getPath(S.profile, path) ? 'checked' : ''}></label>`;
const optColor = (path, label) => { const v = getPath(S.profile, path); return `<div class="row" style="align-items:flex-end"><label class="field" style="flex:0 0 auto"><span>${label}</span><input type="color" data-bind="${path}" value="${esc(v || S.profile.card.accent)}"></label>${v ? `<button type="button" class="btn btn-sm" data-set="${path}" data-val="">Original colour</button>` : ''}</div>`; };
const mediaUrl = (k) => `/m/${k}`;
const isVideo = (k) => /\.(mp4|webm)$/.test(k);
const isAudio = (k) => /\.(mp3|ogg|wav|m4a)$/.test(k) || (/\.webm$/.test(k) && S.media.find((m) => m.key === k)?.kind === 'audio');
function thumb(k) {
  if (!k) return svg(UI.plus);
  if (isAudio(k)) return svg(LINK_ICONS.music);
  if (isVideo(k)) return `<video src="${mediaUrl(k)}" muted preload="metadata"></video>`;
  return `<img src="${mediaUrl(k)}" alt="">`;
}
function picker(path, kind, label = 'Choose') {
  const k = getPath(S.profile, path);
  const m = S.media.find((x) => x.key === k);
  return `<div class="mpick"><div class="thumb">${thumb(k)}</div><div class="meta"${k ? ' translate="no"' : ''}>${k ? esc(m?.name || k) : 'No file'}</div>
    <button type="button" class="btn btn-sm" data-act="pick" data-path="${path}" data-kind="${kind}">${label}</button>
    ${k ? `<button type="button" class="icon-btn" data-act="clear" data-path="${path}" aria-label="Remove">${svg(UI.close, 'ico')}</button>` : ''}</div>`;
}
function moveBtns(list, i, len) {
  return `<button type="button" class="icon-btn" data-act="up" data-list="${list}" data-i="${i}" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>${svg(UI.up)}</button>
    <button type="button" class="icon-btn" data-act="down" data-list="${list}" data-i="${i}" aria-label="Move down" ${i === len - 1 ? 'disabled' : ''}>${svg(UI.down)}</button>`;
}
const handle = () => `<span class="handle" data-handle title="Drag to reorder">${svg(UI.grip)}</span>`;
// Long lists (links, tracks, blocks) show collapsed rows; one click opens the editor of a row.
const foldBtn = (id, label, own = false) => `<button type="button" class="grow fold" data-act="fold" data-id="${esc(id)}" aria-expanded="${S.open.has(id)}"><span${own ? ' translate="no"' : ''}>${esc(label)}</span>${svg(UI.down, 'ico chev')}</button>`;
const foldBody = (id, inner) => `<div class="item-body" data-body="${esc(id)}" ${S.open.has(id) ? '' : 'hidden'}>${inner}</div>`;
const delBtn = (list, i, label = 'Delete') => `<button type="button" class="icon-btn" data-act="del" data-list="${list}" data-i="${i}" aria-label="${label}">${svg(UI.trash)}</button>`;

const openNew = (id) => { S.open.add(id); return id; };

// ---------------- panels ----------------
const P = {};

const currentTemplate = () => TEMPLATES.find((t) => Object.entries(t.card).every(([k, v]) => S.profile.card[k] === v) && (ownBackground(S.profile.bg) || S.profile.bg.preset === t.bg.preset));
const fmtDate = (ms) => (ms ? new Intl.DateTimeFormat(lang(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ms)) : '—');
const state = (on, yes, no) => `<span class="pill ${on ? 'on' : 'off'}">${on ? yes : no}</span>`;
const goto = (k, label = 'Edit') => `<button type="button" class="btn btn-sm btn-quiet" data-goto="${k}">${label}</button>`;

P.overview = () => {
  const p = S.profile;
  const links = p.links.filter((l) => safeUrl(l.url)).length;
  const blocks = p.sections.filter((s) => s.on).length;
  const tracks = p.audio.tracks.filter((t) => t.media).length;
  const tpl = currentTemplate();
  const days = S.views.days || [];
  const today = days.at(-1)?.n || 0;
  const week = days.slice(-7).reduce((s, d) => s + d.n, 0);
  const url = location.host;
  return `<h1>Overview</h1><p class="hint">Your card in numbers.</p>
  <div class="kpis">
    <div class="kpi"><b>${nf(S.views.total)}</b><span>Views</span><small>${nf(today)} today · ${nf(week)} over 7 days</small></div>
    <div class="kpi"><b>${links}</b><span>Published links</span><small>${p.links.length - links ? `${p.links.length - links} without a valid address` : 'All valid'}</small></div>
    <div class="kpi"><b>${S.media.length}</b><span>Media</span><small>${S.quota ? `${fmtSize(S.quota.used)} / ${fmtSize(S.quota.quota)}` : ''}</small></div>
    <div class="kpi"><b>${tracks}</b><span>Audio tracks</span><small>${p.audio.enabled ? 'Music on' : 'Music off'}</small></div>
    <div class="kpi"><b>${blocks}</b><span>Active blocks</span><small>${p.layout.mode === 'long' ? 'Long page' : 'Compact card'}</small></div>
  </div>
  ${viewsGroup()}`;
};

const nf = (n) => new Intl.NumberFormat(lang()).format(n || 0);
function viewsGroup() {
  const days = S.views.days || [];
  const max = Math.max(1, ...days.map((d) => d.n));
  const idx = S.profile.card.items.findIndex((i) => i.k === 'views');
  const fmtDay = (d) => new Intl.DateTimeFormat(lang(), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'));
  return `<div class="group"><div class="views-head"><h2>Views over 14 days</h2><span class="hint">A visitor counts once a day. Your own visits and bots are not counted.</span></div>
    <div class="views-chart" role="img" aria-label="Views per day over the last 14 days">${days.map((d, i) => `<div class="bar ${i === days.length - 1 ? 'today' : ''}" title="${fmtDay(d.day)} : ${nf(d.n)}"><i style="height:${Math.max(2, Math.round((d.n / max) * 100))}%"></i><span>${(days.length - 1 - i) % 2 === 0 ? fmtDay(d.day).replace('.', '') : ''}</span></div>`).join('')}</div>
    <table class="sr"><caption>Views per day</caption><tbody>${days.map((d) => `<tr><th scope="row">${fmtDay(d.day)}</th><td>${d.n}</td></tr>`).join('')}</tbody></table>
    ${idx >= 0 ? toggle(`card.items.${idx}.on`, 'Show the number of views on the card', 'The total is shown discreetly. Its position is set in Layout.') : ''}</div>`;
}

const shapeRadius = { rounded: '14px', square: '0', cut: '0', ticket: '8px', slant: '0' };
const shapeClip = { cut: 'polygon(9px 0,calc(100% - 9px) 0,100% 9px,100% calc(100% - 9px),calc(100% - 9px) 100%,9px 100%,0 calc(100% - 9px),0 9px)', slant: 'polygon(0 10px,100% 0,100% 100%,0 100%)' };
function tplVisual(t) {
  const [a, b] = GRADIENTS[t.bg.preset] || ['#000', '#222'];
  const c = t.card;
  const hex = Math.round(c.opacity * 255).toString(16).padStart(2, '0');
  return `<div class="tpl-vis" style="background:linear-gradient(150deg,${a},${b})">
    <div class="tpl-card" style="background:${c.surface}${hex};color:${c.text};border-radius:${shapeRadius[c.shape]};${shapeClip[c.shape] ? `clip-path:${shapeClip[c.shape]};` : ''}font-family:${esc(FONTS[c.font]?.stack || 'sans-serif')}">
      <i style="background:${c.accent};${avStyle[c.avatarShape]}"></i><b>Aa</b><em><u style="background:${c.accent}"></u><u style="background:${c.accent}"></u><u style="background:${c.accent}"></u></em></div></div>`;
}
P.templates = () => {
  const cur = currentTemplate();
  return `<h1>Templates and backups</h1><p class="hint">A template changes the look, never your content. A backup is made before each change.</p>
  ${S.undoTpl ? `<p class="notice" style="display:flex;align-items:center;gap:12px;margin-bottom:12px"><span style="flex:1">Template “${esc(S.undoTpl.name)}” applied.</span><button type="button" class="btn btn-sm" data-act="undo-tpl">Undo</button></p>` : ''}
  ${snapsGroup()}
  <div class="tpl-grid">${TEMPLATES.map((t) => `<article class="tpl ${cur?.id === t.id ? 'current' : ''}">${tplVisual(t)}
    <div class="tpl-body"><h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p>
      ${cur?.id === t.id ? '<span class="pill on">Applied</span>' : `<div><button type="button" class="btn btn-sm" data-act="apply-tpl" data-id="${t.id}">Apply</button></div>`}</div></article>`).join('')}</div>`;
};

// Appearance backups, kept on the server: one is made automatically before every theme change.
function snapsGroup() {
  if (S.snaps === null) { loadSnaps(); return '<div class="group"><h2>Backups</h2><p class="hint">Loading…</p></div>'; }
  return `<div class="group"><div class="views-head"><h2>Backups</h2><button type="button" class="btn btn-sm" data-act="snap-save">Back up now</button></div>
    <p class="hint">Before each template change, your current look is saved here. Restoring brings back the look (card, background, welcome screen, animations, cursor) without touching your content. The last 20 are kept.</p>
    ${S.snaps.length ? `<div class="list">${S.snaps.map((x) => `<div class="item"><div class="item-head" style="gap:10px"><span style="flex:1;min-width:0"><b translate="no">${esc(x.label)}</b><br><small class="hint">${fmtDate(x.created_at)}</small></span>
      <button type="button" class="btn btn-sm" data-act="snap-restore" data-id="${x.id}">Restore</button>
      <button type="button" class="btn btn-sm btn-quiet" data-act="snap-del" data-id="${x.id}" aria-label="Delete the backup">Delete</button></div></div>`).join('')}</div>` : '<p class="hint">No backups yet.</p>'}</div>`;
}
async function loadSnaps() {
  try { S.snaps = (await api('/api/snapshots')).snapshots; } catch { S.snaps = []; }
  if (S.panel === 'templates') renderPanel();
}
async function saveSnap(label) {
  const r = await api('/api/snapshots', { method: 'POST', body: JSON.stringify({ label, profile: S.profile }) });
  S.snaps = [r.snapshot, ...(S.snaps || [])].slice(0, 20);
}
const LOOK = ['bg', 'intro', 'cursor', 'fx', 'banner', 'particles'];

P.profile = () => {
  const p = S.profile;
  return `<h1>Identity</h1><p class="hint">Photo, name, bio and badges.</p>
  <div class="group"><h2>Profile picture</h2>${picker('avatar', 'image')}<p class="hint">It is also used as the browser tab icon. Its shape is set in Card style.</p></div>
  <div class="group"><h2>Display name</h2>
    ${field('Displayed name', text('name', 'maxlength="40"'))}
    <div class="field"><span>Name animation</span>${tiles('card.nameFx', OPTIONS.nameFx)}</div></div>
  <div class="group"><h2>Bio</h2>
    ${field('Text content', area('bio', 'maxlength="300" rows="3"'), `<span data-count="bio">${p.bio.length}</span> / 300`)}
    <div class="field"><span>Bio effect</span>${tiles('card.bioFx', OPTIONS.bioFx)}</div>
    ${p.card.bioFx !== 'none' ? '<p class="hint">One sentence per line: they appear one after another, in a loop.</p>' : ''}
  </div>
  <div class="group"><h2>Status</h2><p class="hint">A dot on your picture and a short sentence, like on Discord.</p>${tiles('status.type', OPTIONS.status)}
    <div class="row">${field('Emoji', text('status.emoji', 'maxlength="8" style="max-width:90px;font-size:18px"'))}${field('Sentence', text('status.text', 'maxlength="80"'))}</div></div>
  <div class="group"><h2>Details</h2><div class="cols-2">${field('Pronouns', text('details.pronouns', 'maxlength="30"'))}${field('Location', text('details.location', 'maxlength="40"'))}</div>
    ${toggle('details.clock', 'Show my local time')}
    ${p.details.clock ? field('Time zone', `<select class="select" data-bind="details.tz"><option value="">${'The visitor’s'}</option>${Intl.supportedValuesOf('timeZone').map((z) => `<option ${p.details.tz === z ? 'selected' : ''} translate="no">${z}</option>`).join('')}</select>`) : ''}</div>
  <div class="group"><h2>Badges</h2><p class="hint">Pick the ones that describe you. They appear in the order you select them.</p>
    <div class="chips">${BADGES.map(([k, l]) => `<button type="button" class="chip" data-act="badge" data-k="${k}" aria-pressed="${p.badges.includes(k)}">${svg(BADGE_ICONS[k])}${esc(l)}</button>`).join('')}</div>
    <div class="field"><span>Badge style</span>${tiles('card.badgeStyle', OPTIONS.badgeStyle)}</div>
    ${optColor('card.badgeColor', 'Badge colour')}
    <p class="hint">If badges get lost in the background: Links › Logo legibility.</p></div>`;
};
P.tab = () => {
  const p = S.profile;
  return `<h1>Browser tab</h1><p class="hint">Tab title and icon.</p>
  <div class="group"><h2>Title</h2>
    <div class="tab-demo" aria-hidden="true">${p.avatar ? `<img src="/m/${esc(p.avatar)}" alt="">` : '<i></i>'}<span data-tabdemo></span></div>
    ${field('Text content', text('tab.text', `maxlength="60" placeholder="${esc(p.name || S.user.username)}"`), 'Leave empty to use your displayed name.')}
    <div class="field"><span>Animation</span>${tiles('tab.anim', OPTIONS.tabAnim)}</div>
    ${p.tab.anim !== 'none' ? `<div class="field"><span>Speed</span>${tiles('tab.speed', OPTIONS.tabSpeed)}</div>` : ''}</div>
  <div class="group"><h2>Icon</h2><p class="hint">The tab icon is your profile picture cut into a circle (set in Identity). Without a picture, the site logo is used.</p></div>`;
};

function linkRow(l, i, len) {
  const app = l.kind === 'app' ? APPS[l.app] : null;
  const valid = !!safeUrl(l.url);
  const lead = l.iconMedia ? `<img src="${mediaUrl(l.iconMedia)}" alt="">` : app ? svg(app) : svg(LINK_ICONS[l.icon] || LINK_ICONS.link);
  const body = app
    ? `<div class="cols-2">${field(l.app === 'discord' ? 'Discord ID' : 'Username or address', `<input class="input" data-applink="${i}" value="${esc(l.url)}" placeholder="${esc(l.app === 'discord' ? '123456789012345678' : app.url ? app.url.replace('{}', 'your-name') : 'https://…')}">`)}
       ${field('Label (optional)', text(`links.${i}.label`, `maxlength="40" placeholder="${esc(l.app === 'discord' ? 'Add me on Discord' : app.name)}"`))}</div>
       ${l.app === 'discord' ? '<p class="hint">The button opens your Discord profile, where visitors can add you as a friend. To find your ID: on Discord, Settings › Advanced › turn on “Developer Mode”, then right-click your name › “Copy User ID”. You can also paste a server invite (discord.gg/…). No account is linked to the site.</p>' : ''}`
    : `<div class="cols-2">${field('Address', text(`links.${i}.url`, 'placeholder="https://…" inputmode="url"'))}${field('Label', text(`links.${i}.label`, 'maxlength="40" placeholder="My site"'))}</div>
       <div class="field"><span>Icon</span><div class="icon-pick">${Object.keys(LINK_ICONS).map((k) => `<button type="button" data-act="link-icon" data-i="${i}" data-k="${k}" aria-label="Icon: ${k}" aria-pressed="${!l.iconMedia && (l.icon || 'link') === k}">${svg(LINK_ICONS[k])}</button>`).join('')}</div></div>
       <div class="field"><span>Or import your own icon</span>${picker(`links.${i}.iconMedia`, 'image', 'Import')}</div>`;
  return `<div class="item" data-i="${i}"><div class="item-head">${handle()}<span class="lead">${lead}</span>
    ${foldBtn(l.id, l.label || app?.name || 'Custom link', !!l.label)}${moveBtns('links', i, len)}${delBtn('links', i, 'Delete this link')}</div>
    ${foldBody(l.id, body)}<span class="sub" data-valid="${i}">${l.url ? (valid ? esc(safeUrl(l.url)) : 'Invalid address: this link stays hidden until it is fixed.') : 'Add an address to publish this link.'}</span></div>`;
}
P.links = () => {
  const p = S.profile;
  return `<h1>Links</h1><p class="hint">Your accounts and links.</p>
  <div class="group"><h2>Display on the card</h2>${tiles('card.linksStyle', OPTIONS.linksStyle)}
    <div class="field"><span>Icon shape</span>${tiles('card.iconShape', OPTIONS.iconShape)}</div>${field('Icon size', range('card.iconSize', 16, 40, 1, ' px'))}</div>
  <div class="group"><h2>Logo legibility</h2><p class="hint">Optional: if your logos and badges get lost in the background, give them a shadow or a pill.</p>${tiles('card.logoBoost', OPTIONS.logoBoost)}</div>
  <div class="group"><h2>Add an app</h2><div class="app-grid">${Object.entries(APPS).map(([k, a]) => `<button type="button" data-act="add-app" data-app="${k}">${svg(a)}${esc(a.name)}</button>`).join('')}</div>
    <div><button type="button" class="btn btn-sm" data-act="add-custom">${svg(UI.plus)}Custom link</button></div></div>
  <div class="group"><h2>Your links (${p.links.length} / 30)</h2>
    ${p.links.length ? `<div class="list" data-sortable="links">${p.links.map((l, i) => linkRow(l, i, p.links.length)).join('')}</div>` : '<p class="empty">No links yet. Pick an app above.</p>'}</div>`;
};

function quotaHtml() {
  const q = S.quota;
  if (!q) return '';
  const pct = Math.min(100, Math.round((q.used / q.quota) * 100));
  let note = '';
  if (!q.enabled) note = '<p class="notice bad">Media storage is not set up on this server: uploads are turned off.</p>';
  else if (q.globalFull) note = '<p class="notice bad">Uploads paused: the service is close to its free storage limit. Your existing files stay online.</p>';
  else if (pct >= 80) note = `<p class="notice warn">Space ${pct}% full. Beyond ${fmtSize(q.quota)}, new files will be refused.</p>`;
  return `<div class="quota ${pct >= 80 ? 'warn' : ''}"><div class="row" style="justify-content:space-between"><span class="label">Space used</span><span class="hint">${fmtSize(q.used)} / ${fmtSize(q.quota)} · ${q.files} / ${q.maxFiles} files</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div></div>${note}`;
}
const uploadDisabled = () => !S.quota?.enabled || S.quota?.globalFull;
function dropZone(kind) {
  const accept = { image: 'image/png,image/jpeg,image/webp,image/gif', audio: 'audio/*', video: 'video/mp4,video/webm', visual: 'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm', any: 'image/png,image/jpeg,image/webp,image/gif,audio/*,video/mp4,video/webm' }[kind];
  const limits = S.quota?.limits || { image: 5e6, audio: 15e6, video: 30e6 };
  if (uploadDisabled()) return '';
  return `<label class="drop" data-drop>${svg(UI.upload)}<span><strong>Import a file</strong> or drop it here</span>
    <span class="hint">Images ${fmtSize(limits.image)} max · audio ${fmtSize(limits.audio)} · video ${fmtSize(limits.video)}</span>
    <input type="file" class="sr" accept="${accept}" data-upload="${kind}" ${kind === 'any' ? 'multiple' : ''}></label><p class="msg" data-upmsg aria-live="polite"></p>`;
}
P.media = () => `<h1>Media</h1><p class="hint">Your images, videos and sounds. Deleting a file also removes it from the card.</p>
  <div class="group">${quotaHtml()}${dropZone('any')}</div>
  <div class="group"><h2>Your files</h2>${S.media.length ? `<div class="media-grid">${S.media.map((m) => `<div class="mcard"><div class="mprev">${thumb(m.key)}</div>
    <div class="minfo"><span translate="no" title="${esc(m.name)}">${esc(m.name || m.key)}<br>${fmtSize(m.size)}</span><button type="button" class="icon-btn" data-act="del-media" data-key="${m.key}" aria-label="Delete this file">${svg(UI.trash)}</button></div></div>`).join('')}</div>`
    : '<p class="empty">No files imported.</p>'}</div>`;

const fontTiles = (path) => tiles(path, FONT_NAMES.map((f) => [f, f]), (v, l) => `<span class="sample" style="font-family:${esc(FONTS[v].stack)}">Aa</span><span>${esc(l)}</span>`);

P.intro = () => {
  const it = S.profile.intro;
  return `<h1>Welcome screen</h1><p class="hint">The “click to enter” screen, shown before the card.</p>
  <div class="group">${toggle('intro.enabled', 'Show the welcome screen', 'When off, the card is shown directly and music waits for the visitor to press play.')}</div>
  <div class="group"><h2>Logo</h2>${tiles('intro.mode', OPTIONS.introMode)}
    ${it.mode === 'text' ? field('Letter, name, word or emoji', text('intro.text', 'maxlength="24"')) : picker('intro.media', 'image', 'Choose the logo')}
    ${field('Invitation text', text('intro.hint', 'maxlength="40" placeholder="click to enter"'))}</div>
  <div class="group"><h2>Logo style</h2>${tiles('intro.style', OPTIONS.logoStyle)}</div>
  <div class="group"><h2>Entrance animation</h2>${tiles('intro.anim', OPTIONS.introAnim)}
    <div class="field"><span>Exit on click</span>${tiles('intro.exit', OPTIONS.introExit)}</div>
    ${it.anim === 'glitch' ? field('Flicker intensity', range('intro.glitch', 1, 10)) : ''}</div>
  <div class="group"><h2>Logo font</h2>${fontTiles('intro.font')}</div>
  <div class="group"><h2>Settings</h2>
    ${field('Size', range('intro.size', 24, 180, 1, ' px'))}
    ${field('Welcome background blur', range('intro.blur', 0, 40, 1, ' px'))}
    <div class="row">${color('intro.color', 'Colour')}</div></div>`;
};

const shapeStyle = {
  rounded: 'border-radius:9px', square: 'border-radius:0', cut: 'clip-path:polygon(7px 0,calc(100% - 7px) 0,100% 7px,100% calc(100% - 7px),calc(100% - 7px) 100%,7px 100%,0 calc(100% - 7px),0 7px)',
  ticket: 'border-radius:5px;-webkit-mask:radial-gradient(circle 5px at 0 50%,#0000 96%,#000) left/51% 100% no-repeat,radial-gradient(circle 5px at 100% 50%,#0000 96%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle 5px at 0 50%,#0000 96%,#000) left/51% 100% no-repeat,radial-gradient(circle 5px at 100% 50%,#0000 96%,#000) right/51% 100% no-repeat',
  slant: 'clip-path:polygon(0 9px,100% 0,100% 100%,0 100%)',
};
const avStyle = { circle: 'border-radius:50%', squircle: 'border-radius:32%', rounded: 'border-radius:12%', hexagon: 'clip-path:polygon(50% 0,93.3% 25%,93.3% 75%,50% 100%,6.7% 75%,6.7% 25%)', diamond: 'clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)', heart: 'clip-path:polygon(50.0% 24.7%,50.1% 23.9%,50.4% 21.8%,51.5% 18.5%,53.3% 14.5%,56.2% 10.3%,60.0% 6.4%,64.8% 3.4%,70.3% 1.6%,76.1% 1.4%,82.1% 2.7%,87.7% 5.6%,92.5% 9.9%,96.2% 15.3%,98.6% 21.4%,99.4% 28.0%,98.6% 34.8%,96.2% 41.5%,92.5% 48.0%,87.7% 54.2%,82.1% 60.1%,76.1% 65.8%,70.3% 71.3%,64.8% 76.6%,60.0% 81.7%,56.2% 86.3%,53.3% 90.5%,51.5% 94.1%,50.4% 96.7%,50.1% 98.4%,50.0% 99.0%,49.9% 98.4%,49.6% 96.7%,48.5% 94.1%,46.7% 90.5%,43.8% 86.3%,40.0% 81.7%,35.2% 76.6%,29.7% 71.3%,23.9% 65.8%,17.9% 60.1%,12.3% 54.2%,7.5% 48.0%,3.8% 41.5%,1.4% 34.8%,0.6% 28.0%,1.4% 21.4%,3.8% 15.3%,7.5% 9.9%,12.3% 5.6%,17.9% 2.7%,23.9% 1.4%,29.7% 1.6%,35.2% 3.4%,40.0% 6.4%,43.8% 10.3%,46.7% 14.5%,48.5% 18.5%,49.6% 21.8%,49.9% 23.9%)', flower: 'clip-path:polygon(50.0% 0.5%,53.2% 1.1%,56.2% 2.8%,58.9% 5.4%,61.1% 8.5%,63.0% 11.6%,64.7% 14.5%,66.4% 16.8%,68.3% 18.4%,70.6% 19.2%,73.4% 19.5%,76.7% 19.5%,80.4% 19.6%,84.2% 20.0%,87.8% 21.0%,90.7% 22.8%,92.9% 25.2%,94.0% 28.3%,94.0% 31.8%,93.1% 35.4%,91.5% 38.9%,89.7% 42.1%,88.1% 45.0%,86.9% 47.6%,86.5% 50.0%,86.9% 52.4%,88.1% 55.0%,89.7% 57.9%,91.5% 61.1%,93.1% 64.6%,94.0% 68.2%,94.0% 71.7%,92.9% 74.7%,90.7% 77.2%,87.8% 79.0%,84.2% 80.0%,80.4% 80.4%,76.7% 80.5%,73.4% 80.5%,70.6% 80.8%,68.3% 81.6%,66.4% 83.2%,64.7% 85.5%,63.0% 88.4%,61.1% 91.5%,58.9% 94.6%,56.2% 97.2%,53.2% 98.9%,50.0% 99.5%,46.8% 98.9%,43.8% 97.2%,41.1% 94.6%,38.9% 91.5%,37.0% 88.4%,35.3% 85.5%,33.6% 83.2%,31.7% 81.6%,29.4% 80.8%,26.6% 80.5%,23.3% 80.5%,19.6% 80.4%,15.8% 80.0%,12.2% 79.0%,9.3% 77.2%,7.1% 74.8%,6.0% 71.7%,6.0% 68.2%,6.9% 64.6%,8.5% 61.1%,10.3% 57.9%,11.9% 55.0%,13.1% 52.4%,13.5% 50.0%,13.1% 47.6%,11.9% 45.0%,10.3% 42.1%,8.5% 38.9%,6.9% 35.4%,6.0% 31.8%,6.0% 28.3%,7.1% 25.2%,9.3% 22.8%,12.2% 21.0%,15.8% 20.0%,19.6% 19.6%,23.3% 19.5%,26.6% 19.5%,29.4% 19.2%,31.7% 18.4%,33.6% 16.8%,35.3% 14.5%,37.0% 11.6%,38.9% 8.5%,41.1% 5.4%,43.8% 2.8%,46.8% 1.1%)', star: 'clip-path:polygon(50.0% 0.5%,53.8% 1.4%,57.3% 3.9%,60.2% 7.6%,62.4% 12.0%,63.9% 16.4%,65.1% 20.3%,66.3% 23.4%,67.9% 25.3%,70.3% 26.3%,73.5% 26.5%,77.7% 26.4%,82.4% 26.5%,87.2% 27.2%,91.6% 28.8%,95.1% 31.3%,97.1% 34.7%,97.4% 38.6%,96.1% 42.7%,93.5% 46.6%,90.0% 50.0%,86.3% 52.9%,82.9% 55.2%,80.4% 57.3%,79.0% 59.4%,78.8% 61.9%,79.7% 65.1%,81.0% 69.0%,82.4% 73.5%,83.2% 78.3%,83.0% 83.0%,81.7% 87.1%,79.1% 90.0%,75.5% 91.6%,71.2% 91.6%,66.7% 90.3%,62.4% 88.0%,58.5% 85.4%,55.2% 82.9%,52.4% 81.1%,50.0% 80.5%,47.6% 81.1%,44.8% 82.9%,41.5% 85.4%,37.6% 88.0%,33.3% 90.3%,28.8% 91.6%,24.5% 91.6%,20.9% 90.0%,18.3% 87.1%,17.0% 83.0%,16.8% 78.3%,17.6% 73.5%,19.0% 69.0%,20.3% 65.1%,21.2% 61.9%,21.0% 59.4%,19.6% 57.3%,17.1% 55.2%,13.7% 52.9%,10.0% 50.0%,6.5% 46.6%,3.9% 42.7%,2.6% 38.6%,2.9% 34.7%,4.9% 31.3%,8.4% 28.8%,12.8% 27.2%,17.6% 26.5%,22.3% 26.4%,26.5% 26.5%,29.7% 26.3%,32.1% 25.3%,33.7% 23.4%,34.9% 20.3%,36.1% 16.4%,37.6% 12.0%,39.8% 7.6%,42.7% 3.9%,46.2% 1.4%)', seal: 'clip-path:polygon(50.0% 0.5%,53.2% 1.9%,56.0% 4.6%,58.7% 6.4%,61.8% 5.8%,65.5% 4.3%,68.9% 4.3%,71.3% 6.7%,72.9% 10.4%,74.7% 13.0%,77.9% 13.7%,81.8% 13.7%,85.0% 15.0%,86.3% 18.2%,86.3% 22.1%,87.0% 25.3%,89.6% 27.1%,93.3% 28.7%,95.7% 31.1%,95.7% 34.5%,94.2% 38.2%,93.6% 41.3%,95.4% 44.0%,98.1% 46.8%,99.5% 50.0%,98.1% 53.2%,95.4% 56.0%,93.6% 58.7%,94.2% 61.8%,95.7% 65.5%,95.7% 68.9%,93.3% 71.3%,89.6% 72.9%,87.0% 74.7%,86.3% 77.9%,86.3% 81.8%,85.0% 85.0%,81.8% 86.3%,77.9% 86.3%,74.7% 87.0%,72.9% 89.6%,71.3% 93.3%,68.9% 95.7%,65.5% 95.7%,61.8% 94.2%,58.7% 93.6%,56.0% 95.4%,53.2% 98.1%,50.0% 99.5%,46.8% 98.1%,44.0% 95.4%,41.3% 93.6%,38.2% 94.2%,34.5% 95.7%,31.1% 95.7%,28.7% 93.3%,27.1% 89.6%,25.3% 87.0%,22.1% 86.3%,18.2% 86.3%,15.0% 85.0%,13.7% 81.8%,13.7% 77.9%,13.0% 74.7%,10.4% 72.9%,6.7% 71.3%,4.3% 68.9%,4.3% 65.5%,5.8% 61.8%,6.4% 58.7%,4.6% 56.0%,1.9% 53.2%,0.5% 50.0%,1.9% 46.8%,4.6% 44.0%,6.4% 41.3%,5.8% 38.2%,4.3% 34.5%,4.3% 31.1%,6.7% 28.7%,10.4% 27.1%,13.0% 25.3%,13.7% 22.1%,13.7% 18.2%,15.0% 15.0%,18.2% 13.7%,22.1% 13.7%,25.3% 13.0%,27.1% 10.4%,28.7% 6.7%,31.1% 4.3%,34.5% 4.3%,38.2% 5.8%,41.3% 6.4%,44.0% 4.6%,46.8% 1.9%)', octagon: 'clip-path:polygon(29.3% 0,70.7% 0,100% 29.3%,100% 70.7%,70.7% 100%,29.3% 100%,0 70.7%,0 29.3%)', shield: 'clip-path:polygon(50% 0,72% 8%,96% 11%,96% 48%,91% 66%,80% 81%,66% 92%,50% 100%,34% 92%,20% 81%,9% 66%,4% 48%,4% 11%,28% 8%)' };

P.card = () => `<h1>Card style</h1><p class="hint">Font, shapes, colours and material.</p>
  <div class="group"><h2>Font</h2>${fontTiles('card.font')}<p class="hint">Fonts under the SIL Open Font License, with a system font as fallback.</p></div>
  <div class="group"><h2>Card shape</h2>${tiles('card.shape', OPTIONS.cardShape, (v, l) => `<span class="shape" style="${shapeStyle[v]}"></span><span>${esc(l)}</span>`)}</div>
  <div class="group"><h2>Dimensions</h2>
    ${field('Card width', range('card.width', 300, 640, 10, ' px'))}
    ${S.profile.card.shape === 'rounded' ? field('Corner rounding', range('card.radius', 0, 60, 1, ' px')) : ''}
    ${field('Inner margin', range('card.pad', 12, 48, 1, ' px'))}
    ${field('Space between elements', range('card.gap', 4, 32, 1, ' px'))}
    ${field('Picture size', range('card.avatarSize', 64, 180, 2, ' px'))}
    <div class="field"><span>Alignment</span>${tiles('card.align', OPTIONS.cardAlign)}</div></div>
  <div class="group"><h2>Text</h2>
    ${field('Name size', range('card.nameSize', 18, 64, 1, ' px'))}
    ${field('Name letter spacing', range('card.nameSpacing', 0, 12, 1, ' px'))}
    <div class="field"><span>Name letter case</span>${tiles('card.nameCase', OPTIONS.nameCase)}</div>
    ${field('Bio size', range('card.bioSize', 12, 22, 1, ' px'))}</div>
  <div class="group"><h2>Border and shadow</h2>
    ${field('Border thickness', range('card.borderWidth', 0, 6, 1, ' px'))}${optColor('card.borderColor', 'Border colour')}
    <div class="field"><span>Shadow</span>${tiles('card.shadow', OPTIONS.cardShadow)}</div></div>
  <div class="group"><h2>Banner</h2><p class="hint">A strip at the top of the card, behind the picture.</p>${tiles('banner.type', OPTIONS.bannerType)}
    ${S.profile.banner.type === 'image' ? picker('banner.media', 'image') : S.profile.banner.type !== 'none' ? `<div class="row">${color('banner.a', 'Colour 1')}${S.profile.banner.type === 'gradient' ? color('banner.b', 'Colour 2') : ''}</div>` : ''}
    ${S.profile.banner.type !== 'none' ? `${field('Height', range('banner.height', 60, 240, 5, ' px'))}${toggle('banner.overlap', 'The picture overlaps the banner')}` : ''}</div>
  <div class="group"><h2>Picture shape</h2>${tiles('card.avatarShape', OPTIONS.avatarShape, (v, l) => `<span class="av" style="${avStyle[v]}"></span><span>${esc(l)}</span>`)}</div>
  <div class="group"><h2>Colours</h2><div class="row">${color('card.accent', 'Accent')}${color('card.text', 'Text content')}${color('card.surface', 'Card background')}</div>
    ${field('Card background opacity', range('card.opacity', 0, 1, 0.05), 'With liquid glass: the tint of the glass.')}</div>
  <div class="group"><h2>Card material</h2><p class="hint">Liquid glass, frosted, halo…: how the card stands out from the background.</p>${tiles('card.blurFx', OPTIONS.blurFx)}
    ${S.profile.card.blurFx === 'liquid' ? `${field('Glass blur', range('card.glassBlur', 0, 24, 1, ' px'), 'Low: clear glass that lets the background through. High: frosted glass. Edge refraction shows in Chrome, Edge and other Chromium browsers; elsewhere the glass stays clean, without distortion.')}
      ` : ''}</div>`;

P.background = () => {
  const b = S.profile.bg;
  let inner = '';
  if (b.type === 'gradient') {
    inner = `<div class="swatches">${Object.entries(GRADIENTS).map(([k, [a, c]]) => `<button type="button" class="swatch" data-set="bg.preset" data-val="${k}" aria-pressed="${b.preset === k}" aria-label="Gradient: ${k}" style="background:linear-gradient(135deg,${a},${c})"></button>`).join('')}
      <button type="button" class="swatch" data-set="bg.preset" data-val="custom" aria-pressed="${b.preset === 'custom'}" aria-label="Custom gradient" style="background:linear-gradient(${b.angle}deg,${b.a},${b.b})"></button></div>
      ${b.preset === 'custom' ? `<div class="row">${color('bg.a', 'Colour 1')}${color('bg.b', 'Colour 2')}</div>${field('Angle', range('bg.angle', 0, 360, 5, '°'))}` : ''}`;
  } else if (b.type === 'solid') inner = `<div class="row">${color('bg.a', 'Colour')}</div>`;
  else inner = picker('bg.media', b.type, b.type === 'image' ? 'Choose an image' : 'Choose a video') + (b.type === 'video' ? '<p class="hint">The video is muted, looped, and stays still if the visitor asks for less motion.</p>' : '');
  return `<h1>Background and particles</h1><p class="hint">What sits behind the card.</p>
  <div class="group"><h2>Background</h2>${tiles('bg.type', OPTIONS.bgType)}${inner}
    ${(b.type === 'image' || b.type === 'video') && !b.media ? '<p class="hint">With no file chosen, a neutral gradient is shown.</p>' : ''}</div>
  <div class="group"><h2>Pattern</h2>${tiles('bg.pattern', OPTIONS.bgPattern)}${b.pattern !== 'none' ? field('Pattern opacity', range('bg.patternOpacity', 0.02, 0.6, 0.02)) : ''}
    ${b.type === 'gradient' ? toggle('bg.flow', 'Animated gradient') : ''}</div>
  <div class="group"><h2>Background blur and brightness</h2>${field('Background blur', range('bg.blur', 0, 40, 1, ' px'))}${field('Darkening', range('bg.dim', 0, 0.9, 0.05))}</div>
  <div class="group"><h2>Particles</h2><p class="hint">Elements floating between the background and the card. Turned off if the visitor asks for less motion.</p>${tiles('particles.type', OPTIONS.particles)}
    ${S.profile.particles.type === 'emoji' ? field('Emoji', text('particles.emoji', 'maxlength="8" style="max-width:90px;font-size:18px"')) : ''}
    ${S.profile.particles.type !== 'none' ? `${field('Amount', range('particles.amount', 5, 120, 5))}<div class="field"><span>Speed</span>${tiles('particles.speed', OPTIONS.tabSpeed)}</div>
      <div class="row" style="align-items:flex-end"><label class="field" style="flex:0 0 auto"><span>Colour</span><input type="color" data-bind="particles.color" value="${esc(S.profile.particles.color || PARTICLE_COLORS[S.profile.particles.type])}"></label>${S.profile.particles.color ? '<button type="button" class="btn btn-sm" data-set="particles.color" data-val="">Original colour</button>' : ''}</div>` : ''}</div>`;
};

P.motion = () => `<h1>Card animations</h1><p class="hint">How the card appears and moves.</p>
  <p class="hint">Other animations: ${goto('profile', 'Identity')}${goto('background', 'Background and particles')}${goto('tab', 'Browser tab')}</p>
  <div class="group"><h2>Card entrance</h2>${tiles('card.reveal', OPTIONS.reveal)}<div><button type="button" class="btn btn-sm" data-act="replay">${svg(UI.replay)}Replay in the preview</button></div></div>
  <div class="group"><h2>Movement</h2>${tiles('card.motion', OPTIONS.motion)}</div>
  <p class="hint">Borders, reflections, ambience, clicks: ${goto('effects', 'Effects')}</p>`;

P.frames = () => {
  const f = S.profile.fx;
  const tint = (k, label) => `<div class="row" style="align-items:flex-end"><label class="field" style="flex:0 0 auto"><span>${label}</span><input type="color" data-bind="fx.${k}" value="${esc(f[k] || '#ffffff')}"></label>${f[k] ? `<button type="button" class="btn btn-sm" data-set="fx.${k}" data-val="">Original colour</button>` : ''}</div>`;
  return `<h1>Frames</h1><p class="hint">Decorate your profile picture and your card.</p>
  <div class="group"><h2>Picture frame</h2><p class="hint">Drawn for a round picture; they also work with the other shapes.</p>${tiles('fx.frame', OPTIONS.frame, (v, l) => `${frameThumb(v)}<span>${esc(l)}</span>`)}
    ${f.frameMedia ? '<p class="notice">Your imported image is used instead. Remove it to go back to the frames above.</p>' : f.frame !== 'none' ? tint('frameColor', 'Main colour') : ''}</div>
  <div class="group"><h2>Frame effects</h2>${tiles('fx.frameFx', OPTIONS.frameFx)}</div>
  <div class="group"><h2>Your own frame</h2><p class="hint">A square image with a transparent background (PNG, WebP or animated GIF). The picture fills the middle 60%.</p>${picker('fx.frameMedia', 'image', 'Import')}</div>
  <div class="group"><h2>Profile picture shape</h2>${tiles('card.avatarShape', OPTIONS.avatarShape, (v, l) => `<span class="av" style="${avStyle[v]}"></span><span>${esc(l)}</span>`)}</div>
  <div class="group"><h2>Card frame</h2>${tiles('fx.cardFrame', OPTIONS.cardFrame, (v, l) => `${cardFrameThumb(v)}<span>${esc(l)}</span>`)}
    ${f.cardFrame !== 'none' ? tint('cardFrameColor', 'Main colour') : ''}</div>
  <p class="hint">Animated rings and halos around the picture: ${goto('effects', 'Effects')}</p>`;
};

P.effects = () => {
  const f = S.profile.fx;
  const g = (title, key, opts, hint = '') => `<div class="group"><h2>${title}</h2>${hint ? `<p class="hint">${hint}</p>` : ''}${tiles('fx.' + key, OPTIONS[opts])}</div>`;
  return `<h1>Effects</h1><p class="hint">Borders, reflections, ambience and clicks. Everything can be combined; the preview shows the result right away.</p>
  <div class="group"><h2>Try</h2><div class="row"><button type="button" class="btn btn-sm" data-act="fx-random">${svg(LINK_ICONS.sparkle)}Random mix</button><button type="button" class="btn btn-sm" data-act="fx-off">Turn everything off</button></div>
    <p class="hint">Don’t like a mix? Undo (Ctrl+Z) takes you back.</p></div>
  ${g('Card border', 'border', 'fxBorder')}
  ${g('Card reflection', 'shine', 'fxShine')}
  ${g('Avatar', 'avatar', 'fxAvatar')}
  ${g('Links on hover', 'links', 'fxLinks')}
  ${g('Links and badges at rest', 'idle', 'fxIdle')}
  ${g('Spotify covers', 'covers', 'fxCovers')}
  ${g('Background movement', 'bg', 'fxBg')}
  ${g('Ambience', 'overlay', 'fxOverlay', 'Sits between the background and the card, with the particles.')}
  ${g('Click effect', 'click', 'fxClick', 'Also works by touch, on phones.')}
  ${f.click === 'emoji' ? `<div class="group">${field('Emoji', text('fx.emoji', 'maxlength="8" style="max-width:90px;font-size:18px"'))}</div>` : ''}
  <div class="group"><h2>Effect colour</h2><div class="row" style="align-items:flex-end"><label class="field" style="flex:0 0 auto"><span>Colour</span><input type="color" data-bind="fx.color" value="${esc(f.color || S.profile.card.accent)}"></label>${f.color ? '<button type="button" class="btn btn-sm" data-set="fx.color" data-val="">Original colours</button>' : ''}</div></div>
  ${g('Performance', 'quality', 'quality', 'Automatic: if the visitor’s device struggles, glass refraction, ambience and some particles are turned off. Lightweight: always off.')}`;
};

P.cursor = () => `<h1>Cursor</h1><p class="hint">Only visible on computers.</p>
  <div class="group"><h2>Shape</h2>${tiles('cursor.shape', OPTIONS.cursorShape)}
    ${S.profile.cursor.shape === 'emoji' ? field('Emoji', text('cursor.emoji', 'maxlength="4" style="max-width:120px;font-size:20px"')) : ''}
    <div class="row">${color('cursor.color', 'Colour')}</div></div>
  <div class="group"><h2>Animation</h2>${tiles('cursor.fx', OPTIONS.cursorFx)}</div>`;

function trackRow(t, i, len) {
  return `<div class="item" data-i="${i}"><div class="item-head">${handle()}<span class="lead">${t.cover ? `<img src="${mediaUrl(t.cover)}" alt="">` : svg(LINK_ICONS.music)}</span>
    ${foldBtn(t.id, t.title || 'Untitled', !!t.title)}${moveBtns('audio.tracks', i, len)}${delBtn('audio.tracks', i, 'Remove this track')}</div>
    ${foldBody(t.id, `<div class="cols-2">${field('Title', text(`audio.tracks.${i}.title`, 'maxlength="80"'))}${field('Artist', text(`audio.tracks.${i}.artist`, 'maxlength="60"'))}</div>
    <div class="cols-2"><div class="field"><span>Audio file</span>${picker(`audio.tracks.${i}.media`, 'audio')}</div><div class="field"><span>Cover</span>${picker(`audio.tracks.${i}.cover`, 'image')}</div></div>
    ${field('Synced lyrics (optional)', area(`audio.tracks.${i}.lyrics`, 'rows="4" placeholder="[00:12.50] First line"'), 'One line per timestamp [minutes:seconds]. Typed by you, never fetched from elsewhere.')}
    ${field('Lyrics offset', range(`audio.tracks.${i}.offset`, -5000, 5000, 100, ' ms'), 'Positive: lyrics come later.')}`)}</div>`;
}
const spotifyStatus = () => {
  const sp = S.profile.spotify;
  if (!sp.id) return 'Nothing embedded. Paste a link or the Spotify embed code.';
  const item = S.profile.card.items.find((i) => i.k === 'spotify');
  return item && !item.on ? 'Hidden: turn on “Spotify” in Layout, Card order.' : `Spotify content embedded: ${sp.type}/${sp.id}`;
};
function spotifyGroup() {
  const sp = S.profile.spotify;
  const value = sp.id ? `https://open.spotify.com/${sp.type}/${sp.id}` : '';
  return `<div class="group"><h2>Spotify</h2>
    <p class="hint">Embed a playlist, an album or a track. On Spotify: Share › Embed playlist › Copy, then paste here. A simple share link also works. On the card: a compact list with each track’s cover; a click plays the track from the start. Visitors signed in to Spotify hear the full track; others hear the excerpt chosen by Spotify.</p>
    ${sp.id ? '<p class="notice" data-sp-api>Checking the Spotify list…</p>' : ''}
    <div class="row" style="align-items:end">${field('Link or embed code', `<input class="input" data-spotify value="${esc(value)}" placeholder="https://open.spotify.com/playlist/…" spellcheck="false" autocomplete="off">`)}
      ${sp.id ? `<button type="button" class="btn btn-sm btn-danger" data-act="spotify-clear">${svg(UI.trash)}Remove</button>` : ''}</div>
    <p class="sub hint" data-spotify-status>${esc(spotifyStatus())}</p>
    ${toggle('spotify.compact', 'Very compact', 'List reduced to 3 visible tracks (scroll for the others).')}</div>`;
}

P.music = () => {
  const a = S.profile.audio;
  return `<h1>Music</h1><p class="hint">Spotify and your own tracks.</p>
  ${spotifyGroup()}
  <div class="group">${toggle('audio.enabled', 'Turn on music')}
    ${toggle('audio.autoplay', 'Start on the entrance click', 'Requires the welcome screen.')}
    ${toggle('audio.loop', 'Loop')}
    ${field('Starting volume', range('audio.volume', 0, 1, 0.05))}</div>
  <div class="group"><h2>Tracks (${a.tracks.length} / 10)</h2>
    ${a.tracks.length ? `<div class="list" data-sortable="audio.tracks">${a.tracks.map((t, i) => trackRow(t, i, a.tracks.length)).join('')}</div>` : '<p class="empty">No tracks. Add an audio file you have the right to share.</p>'}
    <div><button type="button" class="btn btn-sm" data-act="add-track" ${a.tracks.length >= 10 ? 'disabled' : ''}>${svg(UI.plus)}Add a track</button></div>
    ${a.enabled && !a.tracks.some((t) => t.media) ? '<p class="notice warn">Music is on but no track has a file: the player stays hidden.</p>' : ''}</div>`;
};

// section editors
function subList(path, items, rowFn, addLabel, max) {
  return `<div class="list" data-sortable="${path}">${items.map((it, i) => `<div class="item" data-i="${i}"><div class="item-head">${handle()}<span class="grow">${i + 1}</span>${moveBtns(path, i, items.length)}${delBtn(path, i)}</div>${rowFn(it, i)}</div>`).join('')}</div>
    <div><button type="button" class="btn btn-sm" data-act="add-sub" data-list="${path}" ${items.length >= max ? 'disabled' : ''}>${svg(UI.plus)}${addLabel}</button></div>`;
}
function sectionEditor(s, si) {
  const base = `sections.${si}.data`;
  const d = s.data;
  switch (s.type) {
    case 'about': return field('Text content', area(`${base}.text`, 'rows="6" maxlength="2000"'), 'Leave an empty line between two paragraphs.');
    case 'links': return `${tiles(`${base}.style`, [['list', 'List'], ['grid', 'Grid']])}<p class="hint">Shows the links from the Links page, larger.</p>`;
    case 'music': return '<p class="hint">Shows your tracks and their synced lyrics (Music page).</p>';
    case 'gallery': return `<div class="list" data-sortable="${base}.items">${d.items.map((it, i) => `<div class="item" data-i="${i}"><div class="item-head">${handle()}<span class="lead">${thumb(it.media)}</span>
        <span class="grow">${esc(it.caption || 'No caption')}</span>${moveBtns(`${base}.items`, i, d.items.length)}${delBtn(`${base}.items`, i)}</div>
        ${field('Caption', text(`${base}.items.${i}.caption`, 'maxlength="120"'))}</div>`).join('')}</div>
      <div><button type="button" class="btn btn-sm" data-act="add-gallery" data-si="${si}" ${d.items.length >= 24 ? 'disabled' : ''}>${svg(UI.plus)}Add an image or a video</button></div>`;
    case 'skills': return subList(`${base}.items`, d.items, (it, i) => `<div class="cols-2">${field('Skill', text(`${base}.items.${i}.name`, 'maxlength="40"'))}${field('Level', range(`${base}.items.${i}.level`, 0, 100, 5, ' %'))}</div>`, 'Add a skill', 30);
    case 'projects': return subList(`${base}.items`, d.items, (it, i) => `<div class="cols-2">${field('Title', text(`${base}.items.${i}.title`, 'maxlength="60"'))}${field('Link (optional)', text(`${base}.items.${i}.url`, 'placeholder="https://…"'))}</div>
        ${field('Description', area(`${base}.items.${i}.desc`, 'rows="2" maxlength="300"'))}<div class="field"><span>Image</span>${picker(`${base}.items.${i}.media`, 'image')}</div>`, 'Add a project', 12);
    case 'faq': return subList(`${base}.items`, d.items, (it, i) => `${field('Question', text(`${base}.items.${i}.q`, 'maxlength="160"'))}${field('Answer', area(`${base}.items.${i}.a`, 'rows="2" maxlength="800"'))}`, 'Add a question', 20);
    case 'contact': return subList(`${base}.items`, d.items, (it, i) => `<div class="cols-2">${field('Heading', text(`${base}.items.${i}.label`, 'maxlength="40" placeholder="Work e-mail"'))}${field('Displayed value', text(`${base}.items.${i}.value`, 'maxlength="120"'))}</div>
        ${field('Link (optional)', text(`${base}.items.${i}.url`, 'placeholder="mailto:… or https://…"'))}`, 'Add a contact method', 10);
    case 'poll': return `${field('Question', text(`${base}.question`, 'maxlength="160"'))}
      <div class="field"><span>Answers (2 to 8)</span><div class="list">${d.options.map((o, i) => `<div class="row" style="align-items:center"><input class="input" data-bind="${base}.options.${i}" value="${esc(o)}" maxlength="80" aria-label="Answer ${i + 1}" style="flex:1">${delBtn(`${base}.options`, i, 'Delete this answer')}</div>`).join('')}</div></div>
      <div><button type="button" class="btn btn-sm" data-act="add-opt" data-list="${base}.options" ${d.options.length >= 8 ? 'disabled' : ''}>${svg(UI.plus)}Add an answer</button></div>
      <p class="hint">Anonymous votes, one per visitor. Results appear after voting.</p>`;
    case 'quiz': return `<div class="list">${d.questions.map((q, qi) => `<div class="item"><div class="item-head"><span class="grow">Question ${qi + 1}</span>${delBtn(`${base}.questions`, qi, 'Delete this question')}</div>
        ${field('Question', text(`${base}.questions.${qi}.q`, 'maxlength="160"'))}
        <div class="field"><span>Answers</span>${q.options.map((o, oi) => `<div class="row" style="align-items:center;margin-bottom:6px"><input class="input" data-bind="${base}.questions.${qi}.options.${oi}" value="${esc(o)}" maxlength="80" aria-label="Answer ${oi + 1}" style="flex:1">${delBtn(`${base}.questions.${qi}.options`, oi, 'Delete this answer')}</div>`).join('')}
          <div><button type="button" class="btn btn-sm" data-act="add-opt" data-list="${base}.questions.${qi}.options" ${q.options.length >= 6 ? 'disabled' : ''}>${svg(UI.plus)}Answer</button></div></div>
        ${field('Correct answer', `<select class="select" data-bind="${base}.questions.${qi}.answer" data-num>${q.options.map((o, oi) => `<option value="${oi}" ${q.answer === oi ? 'selected' : ''}>${esc(o || `Answer ${oi + 1}`)}</option>`).join('')}</select>`)}</div>`).join('')}</div>
      <div><button type="button" class="btn btn-sm" data-act="add-question" data-si="${si}" ${d.questions.length >= 10 ? 'disabled' : ''}>${svg(UI.plus)}Add a question</button></div>`;
    default: return '';
  }
}
P.page = () => {
  const p = S.profile;
  return `<h1>Layout</h1><p class="hint">Order of the elements and blocks below the card.</p>
  <div class="group"><h2>Card order</h2><p class="hint">Drag or use the arrows. Untick to hide an element.</p>
    <div class="list" data-sortable="card.items">${p.card.items.map((it, i) => `<div class="item" data-i="${i}"><div class="item-head">${handle()}
      <span class="grow">${esc(CARD_ITEMS.find((c) => c[0] === it.k)[1])}</span>
      <label class="switch" aria-label="Show this element"><input type="checkbox" data-bind="card.items.${i}.on" ${it.on ? 'checked' : ''}></label>
      ${moveBtns('card.items', i, p.card.items.length)}</div></div>`).join('')}</div></div>
  <div class="group"><h2>Compact card or long page</h2><p class="hint">On a long page, blocks are added below the card and appear smoothly on scroll.</p>${tiles('layout.mode', OPTIONS.layoutMode)}${toggle('layout.hint', 'Show “Scroll down for more”')}
    ${p.layout.mode === 'card' && p.sections.length ? '<p class="notice">Your blocks are saved but hidden while the compact card is selected.</p>' : ''}</div>
  <div class="group"><h2>Add a block</h2><div class="chips">${SECTION_TYPES.map(([t, l]) => `<button type="button" class="chip" data-act="add-section" data-type="${t}" ${p.sections.length >= 20 ? 'disabled' : ''}>${svg(UI.plus)}${esc(l)}</button>`).join('')}</div></div>
  <div class="group"><h2>Your blocks</h2>${p.sections.length ? `<div class="list" data-sortable="sections">${p.sections.map((s, i) => `<div class="item" data-i="${i}">
    <div class="item-head">${handle()}${foldBtn(s.id, s.title || SECTION_TYPES.find((x) => x[0] === s.type)[1], !!s.title)}
      <label class="switch" aria-label="Show this block"><input type="checkbox" data-bind="sections.${i}.on" ${s.on ? 'checked' : ''}></label>
      ${moveBtns('sections', i, p.sections.length)}${delBtn('sections', i, 'Delete this block')}</div>
    ${foldBody(s.id, `${field('Block title', text(`sections.${i}.title`, `maxlength="60" placeholder="${esc(SECTION_TYPES.find((x) => x[0] === s.type)[1])}"`))}
    ${sectionEditor(s, i)}`)}</div>`).join('')}</div>` : '<p class="empty">No blocks. Add one above.</p>'}</div>`;
};

P.advanced = () => `<h1>Advanced</h1><p class="hint">Card language, CSS and a copy of your settings.</p>
  <div class="group"><h2>Card language</h2><p class="hint">For the fixed texts your visitors see. Your own texts are not translated.</p>
    <select class="select" data-bind="lang" aria-label="Card language"><option value="">${'The visitor’s own'}</option>${LANGS.map(([k, n]) => `<option value="${k}" ${S.profile.lang === k ? 'selected' : ''} translate="no">${n}</option>`).join('')}</select></div>
  <div class="group"><h2>Custom CSS</h2><p class="hint">To go further. Card elements have classes starting with .pf-, for example .pf-card or .pf-name.</p>${area('css', 'rows="10" maxlength="6000" spellcheck="false" style="font-family:ui-monospace,monospace;font-size:13px" placeholder=".pf-name { letter-spacing: 2px; }"')}</div>
  <div class="group"><h2>Export and import</h2><p class="hint">A JSON file with all your settings, without images or sounds.</p>
    <div class="row"><button type="button" class="btn btn-sm" data-act="export">Export</button><label class="btn btn-sm">Import<input type="file" accept="application/json,.json" data-import hidden></label></div></div>
  <div class="group"><h2>Reset everything</h2><p class="hint">Restores the original look without touching your content. A backup is made first.</p><div><button type="button" class="btn btn-sm btn-danger" data-act="reset-look">Reset the look</button></div></div>`;

P.account = () => `<h1>Account</h1><p class="hint">Address, password and session.</p>
  <div class="group"><h2>Public address</h2>
    <p class="hint">Your card is shown at the root of the site. Address of this area: <code translate="no">${esc(location.host)}/admin</code></p>
    <p><a href="/" target="_blank" rel="noopener"><strong>${esc(location.host)}</strong></a></p></div>
  <div class="group"><h2>Interface language</h2><select class="select lang-select" aria-label="Interface language" data-langui translate="no"></select></div>
  ${passwordGroup()}
  <div class="group"><h2>Session</h2><div><button type="button" class="btn btn-sm" data-act="logout">${svg(UI.logout)}Sign out</button></div></div>`;
// Password change: current + new password, then a code sent by e-mail to an address chosen among the
// server's CONFIRM_EMAILS (shown masked; the addresses never reach this page in clear).
S.pw = null; // { ready, emails, source } once loaded; S.pwStep: 'form' | 'code'
async function loadPw() {
  try { S.pw = await api('/api/account/password'); } catch { S.pw = { ready: false, emails: [], error: true }; }
  if (S.panel === 'account') renderPanel();
}
function passwordGroup() {
  if (!S.pw) { loadPw(); return '<div class="group"><h2>Password</h2><p class="hint">Loading…</p></div>'; }
  const w = S.pw;
  const head = '<div class="group"><h2>Password</h2>';
  if (!w.ready) {
    return head + `<p class="notice warn">Changing it here requires an e-mail confirmation, and e-mail is not set up on the server yet. In the meantime, change it with this command:<br><code translate="no">npx wrangler secret put OWNER_PASSWORD</code></p></div>`;
  }
  if (S.pwStep === 'code') {
    return head + `<p class="hint">An 8-digit code was sent to ${esc(S.pwSentTo || '')}. It is valid for 15 minutes.</p>
      <form class="pw-form" data-pw="code">${field('Code received by e-mail', '<input class="input" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required style="max-width:160px;letter-spacing:.2em">')}
      <div class="row"><button class="btn btn-sm btn-primary" type="submit">Confirm the change</button><button class="btn btn-sm" type="button" data-act="pw-cancel">Undo</button></div></form></div>`;
  }
  return head + `<p class="hint">A confirmation code is sent by e-mail before any change. Other devices are then signed out.</p>
    <form class="pw-form" data-pw="form" autocomplete="off">
      ${field('Current password', '<input class="input" type="password" name="current" autocomplete="current-password" required>')}
      ${field('New password', '<input class="input" type="password" name="next" autocomplete="new-password" minlength="12" required>', '12 characters minimum.')}
      ${field('Confirm the new password', '<input class="input" type="password" name="again" autocomplete="new-password" minlength="12" required>')}
      ${w.emails.length === 1 ? `<p class="hint">The code will be sent to ${esc(w.emails[0])}.</p><input type="hidden" name="email" value="0">` : `<div class="field"><span>Send the code to</span><div class="pw-mails">${w.emails.map((m, i) => `<label class="pw-mail"><input type="radio" name="email" value="${i}" ${i === 0 ? 'checked' : ''}><span>${esc(m)}</span></label>`).join('')}</div></div>`}
      <div><button class="btn btn-sm btn-primary" type="submit">Send the code</button></div>
    </form></div>`;
}
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('form[data-pw]');
  if (!f) return;
  e.preventDefault();
  const btn = f.querySelector('[type="submit"]');
  const d = new FormData(f);
  try {
    btn.disabled = true;
    if (f.dataset.pw === 'form') {
      if (d.get('next') !== d.get('again')) { toast('The two new passwords do not match.', true); return; }
      const r = await api('/api/account/password/request', { method: 'POST', body: JSON.stringify({ current: d.get('current'), next: d.get('next'), email: Number(d.get('email')) }) });
      S.pwStep = 'code'; S.pwSentTo = r.sentTo;
      renderPanel();
      $('panel').querySelector('input[name="code"]')?.focus();
    } else {
      await api('/api/account/password/confirm', { method: 'POST', body: JSON.stringify({ code: d.get('code') }) });
      S.pwStep = 'form'; S.pw = null;
      renderPanel();
      toast('Password changed. Other devices have been signed out.');
    }
  } catch (x) { toast(x.message, true); } finally { btn.disabled = false; }
});

// ---------------- rendering ----------------
function renderNav() {
  let group = '';
  $('nav').innerHTML = PANELS.map(([k, l, ic, g]) => {
    const head = g !== group ? `<span class="nav-group">${esc((group = g))}</span>` : '';
    return `${head}<button type="button" data-panel="${k}" aria-current="${S.panel === k}" title="${esc(l)} (Alt+↑/↓ to change section)">${svg(ic)}<span>${esc(l)}</span></button>`;
  }).join('');
  $('crumb').textContent = panelLabel(S.panel);
}
function renderPanel() {
  const el = $('panel');
  const y = el.scrollTop;
  el.innerHTML = P[S.panel]();
  el.scrollTo({ top: y, behavior: 'instant' });
  if (S.panel === 'music') checkSpotifyApi();
  $('panel').querySelectorAll('.lang-select').forEach(langSelect);
  tabDemo();
}
// Live sample of the animated tab title (Onglet du navigateur).
let stopTabDemo = () => {};
function tabDemo() {
  stopTabDemo();
  const el = $('panel').querySelector('[data-tabdemo]');
  if (!el) { stopTabDemo = () => {}; return; }
  const t = S.profile.tab;
  stopTabDemo = animateTitle(t.text || S.profile.name || S.user.username, t.anim, t.speed, (v) => { el.textContent = v; });
}
// Tells the owner whether the cover list works (server key set, content readable) or the official player is used.
const spApi = new Map();
async function checkSpotifyApi() {
  const sp = S.profile.spotify;
  const box = () => $('panel').querySelector('[data-sp-api]');
  if (!sp.id || !box()) return;
  const key = `${sp.type}/${sp.id}`;
  if (!spApi.has(key)) {
    spApi.set(key, ['playlist', 'album', 'track', 'artist'].includes(sp.type)
      ? fetch(`/api/spotify/${key}`).then(async (r) => ({ ok: r.ok, status: r.status, j: await r.json().catch(() => ({})) })).catch(() => ({ ok: false, status: 0, j: {} }))
      : Promise.resolve({ ok: false, status: 400, j: {} }));
  }
  const res = await spApi.get(key);
  const el = box();
  if (!el) return;
  if (res.ok && res.j.source === 'pages') { el.className = 'notice'; el.textContent = `Covers active: ${res.j.tracks.length} of ${res.j.total} tracks. The Spotify API refuses the request, so the tracks come from Spotify’s public pages (30 at most).`; return; }
  if (res.ok && res.j.tracks?.length) { el.className = 'notice'; el.textContent = `List with covers active: ${res.j.tracks.length} tracks.`; return; }
  spApi.delete(key);
  el.className = 'notice warn';
  el.textContent = res.j.configured === false
    ? 'Spotify key not set up on the server: the card shows Spotify’s official player. See the README to add it.'
    : res.status === 400 ? 'Episodes and podcasts: the card shows Spotify’s official player.'
      : `${res.j.error || 'Spotify list unavailable.'} The card shows Spotify’s official player in the meantime.`;
}
// Frame thumbnails: still images, alive under the mouse.
$('panel').addEventListener('pointerover', (e) => {
  const tile = e.target.closest('.tile');
  if (!tile || tile.contains(e.relatedTarget)) return;
  const list = [...tile.querySelectorAll('.fr-img[data-loop]')];
  if (!list.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const back = list.map((i) => i.src);
  list.forEach((i) => { i.src = i.dataset.loop; });
  tile.addEventListener('pointerleave', () => list.forEach((i, k) => { i.src = back[k]; }), { once: true });
});
let enterTimer = 0;
function enterPanel() {
  const el = $('panel');
  el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter');
  clearTimeout(enterTimer);
  enterTimer = setTimeout(() => el.classList.remove('enter'), 1100);
}
function showPanel(k) {
  if (!PANELS.some(([p]) => p === k)) return;
  const wasIntro = S.panel === 'intro';
  S.panel = k;
  history.replaceState(null, '', '#' + k);
  renderNav(); renderPanel(); $('panel').scrollTo({ top: 0, behavior: 'instant' });
  enterPanel();
  $('nav').querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (wasIntro || k === 'intro') sendPreview(true);
}
$('nav').addEventListener('click', (e) => {
  const b = e.target.closest('[data-panel]');
  if (b) showPanel(b.dataset.panel);
});

// ---------------- settings search (Ctrl+K) ----------------
// The index is read from the pages themselves (titles, field names, switches, choices), so it never drifts
// from what is displayed. A few everyday words are added for settings people name differently.
const SYNONYMS = [
  ['favicon icon tab', 'tab'], ['nickname username animation status pronouns clock', 'profile'], ['glass liquid transparency tint opacity width radius banner', 'card'],
  ['wallpaper video image pattern', 'background'], ['snow rain stars sakura petals', 'background'],
  ['spotify playlist sound audio', 'music'], ['discord github steam social', 'links'], ['order position hide', 'page'],
  ['password sign out language', 'account'], ['theme restore backup', 'templates'], ['mouse pointer', 'cursor'],
  ['intro logo click enter', 'intro'], ['tilt reveal', 'motion'], ['decoration photo avatar pfp border frame', 'frames'],
  ['border shine aurora click smooth performance lag', 'effects'], ['css export import json reset language', 'advanced'],
];
const NOISE = new Set(['none', 'normal', 'still', 'slow', 'fast', 'plain', 'aa']);
const norm = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let findIndex = [];
function buildFindIndex() {
  const out = []; const seen = new Set();
  const parser = new DOMParser();
  for (const [k, label] of PANELS) {
    if (k === 'overview') continue;
    let html = '';
    try { html = P[k](); } catch (err) { console.warn('find index', k, err); continue; }
    const doc = parser.parseFromString('<div>' + html + '</div>', 'text/html');
    translateDom(doc.body); // searched in the reader's language
    out.push({ k, gi: -1, label: tr(label), ctx: 'Open this page', key: norm(tr(label) + ' ' + SYNONYMS.filter(([, sk]) => sk === k).map(([w]) => w).join(' ')) });
    doc.querySelectorAll('.group').forEach((g, gi) => {
      const title = g.querySelector('h2')?.textContent.trim() || '';
      const els = [...g.querySelectorAll('h2, .field > span:first-child, .switch .label, .tile span:last-child, .chip')];
      for (const e of els) {
        const t = e.textContent.trim().replace(/\s*\(.*\)$/, '');
        if (t.length < 3 || NOISE.has(norm(t))) continue;
        const id = k + gi + t;
        if (seen.has(id)) continue;
        seen.add(id);
        const ctx = tr(label) + (title && title !== t ? ' › ' + title : '');
        out.push({ k, gi, label: t, ctx, key: norm(t + ' ' + ctx) });
      }
    });
  }
  findIndex = out;
}
let findSel = 0; let findRes = [];
function renderFind() {
  const q = norm($('find').value.trim());
  const list = $('find-list');
  if (q && !findIndex.length) buildFindIndex();
  if (!q) { list.hidden = true; $('find').setAttribute('aria-expanded', 'false'); $('find').removeAttribute('aria-activedescendant'); return; }
  const words = q.split(/\s+/);
  findRes = findIndex.filter((r) => words.every((w) => r.key.includes(w)))
    .map((r) => ({ r, s: (norm(r.label).startsWith(words[0]) ? 0 : norm(r.label).includes(words[0]) ? 1 : 2) + (r.ctx === 'Open this page' ? (norm(r.label).includes(words[0]) ? -0.5 : 0.5) : 0) }))
    .sort((a, b) => a.s - b.s).slice(0, 9).map((x) => x.r);
  findSel = 0;
  list.innerHTML = findRes.length
    ? findRes.map((r, i) => '<button type="button" role="option" tabindex="-1" id="find-' + i + '" data-find="' + i + '" aria-selected="' + (i === 0) + '"><strong>' + esc(r.label) + '</strong><small>' + esc(r.ctx) + '</small></button>').join('')
    : '<p class="find-empty">No setting matches. Try another word: “background”, “name”, “music”…</p>';
  list.hidden = false; $('find').setAttribute('aria-expanded', 'true');
  markFind();
}
// Tells screen readers which result is selected (the focus stays in the field).
function markFind() {
  $('find-list').querySelectorAll('[data-find]').forEach((b, i) => b.setAttribute('aria-selected', String(i === findSel)));
  if (findRes.length) $('find').setAttribute('aria-activedescendant', 'find-' + findSel); else $('find').removeAttribute('aria-activedescendant');
}
function goFind(r) {
  if (!r) return;
  $('find').value = ''; renderFind(); $('find').blur();
  showPanel(r.k);
  if (r.gi < 0) return;
  const g = $('panel').querySelectorAll('.group')[r.gi];
  if (!g) return;
  const target = [...g.querySelectorAll('h2, .field > span:first-child, .switch .label, .tile span:last-child, .chip')]
    .find((e) => e.textContent.trim().replace(/\s*\(.*\)$/, '') === r.label);
  const box = target?.closest('.field, .switch, .tile, .chip') || g;
  setTimeout(() => {
    g.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    for (const el of new Set([g, box])) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800); }
  }, 30);
}
$('find').addEventListener('focus', () => { buildFindIndex(); renderFind(); });
$('find').addEventListener('input', renderFind);
$('find').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (!findRes.length) return;
    e.preventDefault();
    findSel = (findSel + (e.key === 'ArrowDown' ? 1 : -1) + findRes.length) % findRes.length;
    markFind();
    $('find-' + findSel)?.scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') { e.preventDefault(); goFind(findRes[findSel]); }
  else if (e.key === 'Escape') { $('find').value = ''; renderFind(); $('find').blur(); }
});
$('find').addEventListener('blur', () => setTimeout(() => {
  findIndex = []; /* rebuilt next time: the settings shown depend on the current choices */ $('find-list').hidden = true; $('find').setAttribute('aria-expanded', 'false'); }, 150));
$('find-list').addEventListener('mousedown', (e) => { const b = e.target.closest('[data-find]'); if (b) { e.preventDefault(); goFind(findRes[+b.dataset.find]); } });
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('find').focus(); $('find').select(); }
});

// Alt+↑ / Alt+↓: previous / next section.
document.addEventListener('keydown', (e) => {
  if (!e.altKey || e.ctrlKey || e.metaKey || !S.profile || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
  const i = PANELS.findIndex(([k]) => k === S.panel) + (e.key === 'ArrowDown' ? 1 : -1);
  if (i < 0 || i >= PANELS.length) return;
  e.preventDefault();
  showPanel(PANELS[i][0]);
});

window.addEventListener('hashchange', () => {
  const k = location.hash.slice(1);
  if (S.profile && k !== S.panel) showPanel(k);
});

// ---------------- events ----------------
const panel = $('panel');
panel.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.applink !== undefined) {
    const i = +t.dataset.applink;
    const l = S.profile.links[i];
    const tpl = APPS[l.app]?.url;
    const v = t.value.trim();
    const id = v.replace(/^@/, '').replace(/\s+/g, '');
    // Discord: a numeric user ID opens the profile (with "Add friend"); anything else is taken as a server invite code.
    l.url = !v ? '' : /^(https?:|mailto:)/i.test(v) || !tpl ? v
      : l.app === 'discord' && !/^\d{15,22}$/.test(id) ? `https://discord.gg/${id}` : tpl.replace('{}', id);
    const sub = panel.querySelector(`[data-valid="${i}"]`);
    if (sub) sub.textContent = l.url ? (safeUrl(l.url) || 'Invalid address: this link stays hidden until it is fixed.') : 'Add an address to publish this link.';
    changed();
    return;
  }
  if (t.dataset.spotify !== undefined) {
    const v = t.value.trim();
    const sp = parseSpotify(v);
    const st = panel.querySelector('[data-spotify-status]');
    if (sp) {
      const was = S.profile.spotify.id;
      Object.assign(S.profile.spotify, sp);
      const item = S.profile.card.items.find((i) => i.k === 'spotify');
      if (item) item.on = true;
      if (st) st.textContent = spotifyStatus();
      changed({ rerender: !was });
      if (!was) requestAnimationFrame(() => { const inp = panel.querySelector('[data-spotify]'); inp?.focus(); });
    } else if (st) {
      st.textContent = v ? 'Nothing embedded. Paste a link or the Spotify embed code.' : spotifyStatus();
    }
    return;
  }
  const path = t.dataset.bind;
  if (!path) return;
  let v = t.type === 'checkbox' ? t.checked : t.type === 'range' || t.dataset.num !== undefined ? Number(t.value) : t.value;
  setPath(S.profile, path, v);
  const out = panel.querySelector(`[data-out="${path}"]`);
  if (out) out.textContent = v + (out.textContent.match(/[^\d.,-]+$/)?.[0] || '');
  const cnt = panel.querySelector(`[data-count="${path}"]`);
  if (cnt) cnt.textContent = String(v.length);
  if (/^links\.\d+\.url$/.test(path)) {
    const i = path.split('.')[1];
    const sub = panel.querySelector(`[data-valid="${i}"]`);
    if (sub) sub.textContent = v ? (safeUrl(v) || 'Invalid address: this link stays hidden until it is fixed.') : 'Add an address to publish this link.';
  }
  // Toggles that reveal other controls need a re-render.
  changed({ rerender: t.type === 'checkbox' && /^(intro\.enabled|audio\.enabled|layout\.|details\.clock)/.test(path) });
});

const newSectionData = (type) => ({
  about: { text: '' }, links: { style: 'list' }, gallery: { items: [] }, music: {}, skills: { items: [{ name: '', level: 60 }] },
  projects: { items: [{ title: '', desc: '', url: '', media: '' }] }, faq: { items: [{ q: '', a: '' }] }, contact: { items: [{ label: '', value: '', url: '' }] },
  poll: { question: '', options: ['', ''], ids: [0, 1] }, quiz: { questions: [{ q: '', options: ['', ''], answer: 0 }] },
}[type]);
const newSubItem = (path) => {
  if (path.endsWith('skills') || /sections\.\d+\.data\.items$/.test(path)) {
    const si = +path.split('.')[1];
    const type = S.profile.sections[si]?.type;
    return { skills: { name: '', level: 60 }, projects: { title: '', desc: '', url: '', media: '' }, faq: { q: '', a: '' }, contact: { label: '', value: '', url: '' } }[type];
  }
  return '';
};

panel.addEventListener('click', async (e) => {
  const g = e.target.closest('[data-goto]');
  if (g) { showPanel(g.dataset.goto); return; }
  const set = e.target.closest('[data-set]');
  if (set) {
    const cur = getPath(S.profile, set.dataset.set);
    setPath(S.profile, set.dataset.set, typeof cur === 'number' ? Number(set.dataset.val) : set.dataset.val);
    changed({ rerender: true, animate: /^(card\.reveal|intro\.)/.test(set.dataset.set) });
    return;
  }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  const p = S.profile;
  const list = b.dataset.list ? getPath(p, b.dataset.list) : null;
  const i = +b.dataset.i;
  switch (act) {
    case 'up': case 'down': {
      const j = act === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      changed({ rerender: true });
      requestAnimationFrame(() => { // at either end, the arrow just used is disabled: the focus goes to the other one
        const at = (a) => panel.querySelector(`[data-sortable="${b.dataset.list}"] > .item[data-i="${j}"] > .item-head [data-act="${a}"]:not([disabled])`);
        (at(act) || at(act === 'up' ? 'down' : 'up'))?.focus();
      });
      return;
    }
    case 'del':
      if (b.dataset.list === 'sections' && !confirm(tr('Delete this block and its content?'))) return;
      removed(b.dataset.list, i);
      list.splice(i, 1); changed({ rerender: true }); commitHistory(); toast('Deleted. Ctrl+Z to undo.'); return;
    case 'badge': {
      const k = b.dataset.k;
      p.badges = p.badges.includes(k) ? p.badges.filter((x) => x !== k) : [...p.badges, k];
      changed({ rerender: true }); return;
    }
    case 'add-app':
      if (p.links.length >= 30) { toast('30 liens maximum.', true); return; }
      p.links.push({ id: openNew(rid()), kind: 'app', app: b.dataset.app, url: '', label: '', icon: '', iconMedia: '' });
      changed({ rerender: true });
      requestAnimationFrame(() => panel.querySelector(`[data-applink="${p.links.length - 1}"]`)?.focus());
      return;
    case 'add-custom':
      if (p.links.length >= 30) { toast('30 liens maximum.', true); return; }
      p.links.push({ id: openNew(rid()), kind: 'custom', app: '', url: '', label: '', icon: 'link', iconMedia: '' });
      changed({ rerender: true });
      requestAnimationFrame(() => panel.querySelector(`[data-bind="links.${p.links.length - 1}.url"]`)?.focus());
      return;
    case 'link-icon': p.links[i].icon = b.dataset.k; p.links[i].iconMedia = ''; changed({ rerender: true }); return;
    case 'pick': {
      const key = await openPicker(b.dataset.kind);
      if (key) { setPath(p, b.dataset.path, key); changed({ rerender: true }); }
      return;
    }
    case 'clear': setPath(p, b.dataset.path, ''); changed({ rerender: true }); return;
    case 'add-track': {
      const key = await openPicker('audio');
      if (!key) return;
      const m = S.media.find((x) => x.key === key);
      p.audio.tracks.push({ id: openNew(rid()), media: key, cover: '', title: (m?.name || '').replace(/\.[a-z0-9]+$/i, ''), artist: '', lyrics: '', offset: 0 });
      p.audio.enabled = true;
      changed({ rerender: true }); return;
    }
    case 'add-section':
      p.sections.push({ id: openNew(rid()), type: b.dataset.type, title: '', on: true, data: newSectionData(b.dataset.type) });
      if (p.layout.mode === 'card') { p.layout.mode = 'long'; toast('Long page turned on to show this block.'); }
      changed({ rerender: true });
      requestAnimationFrame(() => { const items = panel.querySelectorAll('[data-sortable="sections"] > .item'); items[items.length - 1]?.scrollIntoView({ block: 'start' }); });
      return;
    case 'add-sub': list.push(newSubItem(b.dataset.list)); changed({ rerender: true }); return;
    case 'add-opt': {
      const poll = getPath(p, b.dataset.list.replace(/\.options$/, ''));
      if (poll.ids) poll.ids.push(1000 + Math.floor(Math.random() * 1e9)); // never a number used before: old votes stay out
      list.push(''); changed({ rerender: true }); return;
    }
    case 'add-question': p.sections[+b.dataset.si].data.questions.push({ q: '', options: ['', ''], answer: 0 }); changed({ rerender: true }); return;
    case 'add-gallery': {
      const key = await openPicker('visual');
      if (key) { p.sections[+b.dataset.si].data.items.push({ media: key, caption: '' }); changed({ rerender: true }); }
      return;
    }
    case 'replay': frame.contentWindow.postMessage({ type: 'replay' }, location.origin); return;
    case 'del-media': {
      const m = S.media.find((x) => x.key === b.dataset.key);
      if (!confirm(tr(`Permanently delete “${m?.name || b.dataset.key}”? It will also disappear from your page.`))) return;
      try {
        const r = await api('/api/media/' + b.dataset.key, { method: 'DELETE' });
        S.media = S.media.filter((x) => x.key !== b.dataset.key);
        S.quota = r.quota;
        scrubMedia(b.dataset.key);
        changed({ rerender: true });
        toast('File deleted.');
      } catch (err) { toast(err.message, true); }
      return;
    }
    case 'apply-tpl': {
      const t = TEMPLATES.find((x) => x.id === b.dataset.id);
      if (!t) return;
      b.disabled = true;
      try { await saveSnap(tr(`Before “${t.name}”`)); } catch (err) {
        b.disabled = false; toast('Backup failed, template not applied: ' + err.message, true); return;
      }
      S.undoTpl = { name: t.name, card: structuredClone(p.card), bg: structuredClone(p.bg), intro: structuredClone(p.intro), cursor: structuredClone(p.cursor) };
      applyTemplate(p, t);
      changed({ rerender: true, animate: true });
      return;
    }
    case 'snap-save':
      b.disabled = true;
      try { await saveSnap(tr('Manual backup')); toast('Look backed up.'); } catch (err) { toast(err.message, true); }
      renderPanel();
      return;
    case 'snap-restore': {
      b.disabled = true;
      try {
        const { snapshot } = await api('/api/snapshots/' + b.dataset.id);
        await saveSnap(tr('Before restoring'));
        const { items, ...card } = snapshot.profile.card;
        Object.assign(p.card, card);
        for (const k of LOOK) p[k] = snapshot.profile[k];
        S.undoTpl = null;
        changed({ rerender: true, animate: true });
        toast('Look restored.');
      } catch (err) { b.disabled = false; toast(err.message, true); }
      return;
    }
    case 'snap-del':
      b.disabled = true;
      try { await api('/api/snapshots/' + b.dataset.id, { method: 'DELETE' }); S.snaps = S.snaps.filter((x) => x.id !== b.dataset.id); renderPanel(); } catch (err) { b.disabled = false; toast(err.message, true); }
      return;
    case 'undo-tpl':
      if (!S.undoTpl) return;
      Object.assign(p, { card: { ...S.undoTpl.card, items: p.card.items }, bg: S.undoTpl.bg, intro: S.undoTpl.intro, cursor: S.undoTpl.cursor });
      S.undoTpl = null;
      dropDeadMedia();
      changed({ rerender: true, animate: true });
      return;
    case 'fold': {
      const id = b.dataset.id;
      const open = !S.open.has(id);
      if (open) S.open.add(id); else S.open.delete(id);
      b.setAttribute('aria-expanded', String(open));
      const body = b.closest('.item')?.querySelector(`:scope > [data-body]`);
      if (body) body.hidden = !open;
      if (open) body?.querySelector('input:not([type="range"]), textarea')?.focus({ preventScroll: true });
      return;
    }
    case 'fx-random':
    case 'fx-off': {
      const pick = (o) => { const l = OPTIONS[o]; return l[Math.floor(Math.random() * l.length)][0]; };
      const map = { border: 'fxBorder', shine: 'fxShine', avatar: 'fxAvatar', links: 'fxLinks', idle: 'fxIdle', bg: 'fxBg', overlay: 'fxOverlay', click: 'fxClick', covers: 'fxCovers' };
      for (const [k, o] of Object.entries(map)) p.fx[k] = b.dataset.act === 'fx-off' ? 'none' : pick(o);
      changed({ rerender: true });
      return;
    }
    case 'spotify-clear': p.spotify = { type: '', id: '', compact: p.spotify.compact }; changed({ rerender: true }); return;
    case 'export': {
      const url = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }));
      Object.assign(document.createElement('a'), { href: url, download: 'card-settings.json' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      return;
    }
    case 'reset-look': {
      if (!confirm(tr('Reset the look?'))) return;
      try { await saveSnap(tr('Before reset')); } catch (err) { toast(err.message, true); return; }
      const d = defaultProfile(S.user.username);
      const { items, ...card } = d.card;
      Object.assign(p.card, card);
      for (const k of LOOK) p[k] = { ...d[k], ...(k === 'intro' ? { text: p.intro.text, media: p.intro.media, mode: p.intro.mode, hint: p.intro.hint } : {}) };
      changed({ rerender: true, animate: true });
      return;
    }
    case 'logout': logout(); return;
    case 'pw-cancel': S.pwStep = 'form'; renderPanel(); return;
  }
});
async function logout() {
  clearTimeout(saveTimer);
  while (saving) await new Promise((r) => setTimeout(r, 50));
  if ($('save-state').dataset.s !== 'ok') await save();
  try { await api('/api/auth/logout', { method: 'POST' }); } catch (e) { toast(e.message, true); return; }
  location.replace('/admin');
}
$('logout').addEventListener('click', logout);

// Before an answer is removed: keeps the poll's vote numbers and the quiz's right answer in step with the list.
function removed(path, i) {
  if (!path.endsWith('.options')) return;
  const o = getPath(S.profile, path.replace(/\.options$/, ''));
  if (o.ids) o.ids.splice(i, 1);
  if (typeof o.answer === 'number') o.answer = i < o.answer ? o.answer - 1 : i === o.answer ? 0 : o.answer;
}
// An older state of the card (undo) may use files deleted since: the server would refuse them.
function dropDeadMedia() {
  const known = new Set(S.media.map((m) => m.key));
  const used = JSON.stringify(S.profile).match(/\b[a-z0-9]{20}\.(?:png|jpg|webp|gif|mp3|ogg|wav|m4a|mp4|webm)\b/g) || [];
  new Set(used.filter((k) => !known.has(k))).forEach(scrubMedia);
}
// Remove references to a deleted media everywhere in the profile.
function scrubMedia(key) {
  const walk = (o) => {
    if (Array.isArray(o)) { for (let i = o.length - 1; i >= 0; i--) { if (o[i] && typeof o[i] === 'object') { if ((o[i].media === key) && ('caption' in o[i] || 'lyrics' in o[i])) o.splice(i, 1); else walk(o[i]); } } return; }
    if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (o[k] === key) o[k] = ''; else walk(o[k]); }
  };
  walk(S.profile);
}

panel.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const data = Object.fromEntries(new FormData(f));
  if (f.id === 'slug-form') {
    const msg = $('slug-msg');
    try {
      const r = await api('/api/account/slug', { method: 'POST', body: JSON.stringify({ slug: String(data.slug || '').trim().toLowerCase() }) });
      S.user.username = r.username;
      setPublicUrl();
      sendPreview();
      msg.className = 'msg ok'; msg.textContent = `${location.host}/${r.username}`;
    } catch (err) { msg.className = 'msg err'; msg.textContent = err.message; }
  }
});

// drag & drop reordering (handles only; arrows remain the keyboard path)
let drag = null;
panel.addEventListener('pointerdown', (e) => {
  const h = e.target.closest('[data-handle]');
  if (h) h.closest('.item').draggable = true;
});
// A simple click on a handle starts no drag: the row goes back to normal, its text can be selected again.
document.addEventListener('pointerup', () => { if (!drag) panel.querySelectorAll('.item[draggable="true"]').forEach((x) => { x.draggable = false; }); });
panel.addEventListener('dragstart', (e) => {
  const item = e.target.closest('.item');
  const listEl = item?.parentElement;
  if (!item || !listEl?.dataset.sortable) return;
  drag = { path: listEl.dataset.sortable, from: +item.dataset.i, listEl };
  item.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', '');
});
panel.addEventListener('dragover', (e) => {
  if (!drag) return;
  const item = e.target.closest('.item');
  if (!item || item.parentElement !== drag.listEl) return;
  e.preventDefault();
  panel.querySelectorAll('.drop-target').forEach((x) => x.classList.remove('drop-target'));
  item.classList.add('drop-target');
});
panel.addEventListener('drop', (e) => {
  if (!drag) return;
  const item = e.target.closest('.item');
  if (!item || item.parentElement !== drag.listEl) return;
  e.preventDefault();
  const list = getPath(S.profile, drag.path);
  const to = +item.dataset.i;
  const [moved] = list.splice(drag.from, 1);
  list.splice(to, 0, moved);
  drag = null;
  changed({ rerender: true });
});
panel.addEventListener('dragend', () => {
  drag = null;
  panel.querySelectorAll('.dragging, .drop-target').forEach((x) => x.classList.remove('dragging', 'drop-target'));
  panel.querySelectorAll('.item[draggable="true"]').forEach((x) => { x.draggable = false; });
});

// ---------------- uploads ----------------
const kindOf = (file) => (file.type.startsWith('image/') ? 'image' : file.type.startsWith('audio/') ? 'audio' : file.type.startsWith('video/') ? 'video' : '');
const ACCEPTS = { image: ['image'], audio: ['audio'], video: ['video'], visual: ['image', 'video'], any: ['image', 'audio', 'video'] };
const WANTED = { image: 'an image', audio: 'an audio file', video: 'a video', visual: 'an image or a video' };
function upload(file, wanted, onProgress) {
  return new Promise((resolve, reject) => {
    let kind = kindOf(file);
    if (wanted === 'audio' && file.type === 'video/webm') kind = 'audio';
    if (!kind) return reject(new Error(`“${file.name}”: format not accepted.`));
    if (!ACCEPTS[wanted].includes(kind)) return reject(new Error(`“${file.name}”: choose ${WANTED[wanted]}.`));
    const lim = S.quota?.limits?.[kind];
    if (lim && file.size > lim) return reject(new Error(`“${file.name}” is larger than ${fmtSize(lim)}.`));
    if (S.quota && S.quota.used + file.size > S.quota.quota) return reject(new Error('Personal space full: delete files to continue.'));
    const x = new XMLHttpRequest();
    x.open('POST', `/api/media?kind=${kind}&name=${encodeURIComponent(file.name.slice(0, 80))}`);
    x.upload.onprogress = (ev) => ev.lengthComputable && onProgress?.(Math.round((ev.loaded / ev.total) * 100));
    x.onload = () => {
      let j = {};
      try { j = JSON.parse(x.responseText); } catch {}
      if (x.status >= 200 && x.status < 300) { S.media.unshift(j.media); S.quota = j.quota; resolve(j.media); } else reject(new Error(j.error || 'Upload refused.'));
    };
    x.onerror = () => reject(new Error('Connection lost during the upload.'));
    x.send(file);
  });
}
// Without R2, pictures live in the database: big photos are first reduced here (1920 px, WebP).
// GIF, WebP and animated PNG files are sent untouched, so that they keep moving.
async function shrink(file) {
  if (S.quota?.mode !== 'db' || file.size < 400e3 || !/^image\/(png|jpeg)$/.test(file.type)) return file;
  try {
    if (file.type === 'image/png' && new TextDecoder('latin1').decode(await file.slice(0, 4096).arrayBuffer()).includes('acTL')) return file;
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.86));
    return blob?.type === 'image/webp' && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '.webp'), { type: 'image/webp' }) : file;
  } catch { return file; }
}
async function handleFiles(files, wanted, msgEl) {
  let last = null; const done = []; const failed = [];
  const say = (text, cls = 'msg') => { if (msgEl) { msgEl.className = cls; msgEl.textContent = text; } };
  for (const original of files) {
    const f = await shrink(original);
    try {
      say(`Sending “${f.name}”…`);
      last = await upload(f, wanted, (pct) => say(`Sending “${f.name}”: ${pct}%`));
      done.push(f.name);
    } catch (err) { failed.push(tr(err.message)); }
  }
  // Every refusal stays readable, even when other files went through.
  const ok = done.length > 1 ? tr(`${done.length} files imported.`) : done.length ? tr(`“${done[0]}” imported.`) : '';
  if (failed.length) { if (msgEl) say([...failed, ok].filter(Boolean).join(' '), 'msg err'); else toast(failed.join(' '), true); } else say(ok, 'msg ok');
  return last;
}
// Files chosen or dropped, from the Media page or the picker window.
async function importFiles(files, inp) {
  const inPicker = !!inp.closest('#picker'); const waiting = pickerResolve;
  const msg = inp.closest('.group, .sheet-body')?.querySelector('[data-upmsg]');
  const m = await handleFiles(files, inp.dataset.upload, msg);
  if (inPicker) {
    // Window closed (or opened for something else) during the upload: the file is only kept in Media.
    if (m && waiting && pickerResolve === waiting) { waiting(m.key); $('picker').close(); }
    return;
  }
  if (S.panel !== 'media') return;
  renderPanel();
  const now = $('panel').querySelector('[data-upmsg]');
  if (now && msg) { now.className = msg.className; now.textContent = msg.textContent; }
}
document.addEventListener('change', async (e) => {
  const inp = e.target.closest?.('[data-upload]');
  if (!inp || !inp.files.length) return;
  const files = [...inp.files];
  inp.value = ''; // the same file can be chosen again after an error
  await importFiles(files, inp);
});
document.addEventListener('dragover', (e) => { const d = e.target.closest?.('[data-drop]'); if (d) { e.preventDefault(); d.classList.add('over'); } });
document.addEventListener('dragleave', (e) => { e.target.closest?.('[data-drop]')?.classList.remove('over'); });
document.addEventListener('drop', async (e) => {
  const d = e.target.closest?.('[data-drop]');
  if (!d || !e.dataTransfer?.files?.length) return;
  e.preventDefault();
  d.classList.remove('over');
  await importFiles([...e.dataTransfer.files], d.querySelector('[data-upload]'));
});

// Settings import: checked by the same validator as the server, so a broken file cannot damage the card.
document.addEventListener('change', async (e) => {
  const inp = e.target.closest?.('[data-import]');
  if (!inp?.files.length) return;
  try {
    const data = JSON.parse(await inp.files[0].text());
    if (!data || data.v !== 1 || !data.card) throw new Error('bad file');
    await saveSnap(tr('Before import'));
    S.profile = sanitizeProfile(data, S.user.username, new Set(S.media.map((m) => m.key)));
    changed({ rerender: true, animate: true });
    toast('Settings imported.');
  } catch { toast('File not recognised.', true); }
  inp.value = '';
});

// ---------------- media picker dialog ----------------
let pickerResolve = null;
function openPicker(kind) {
  const dlg = $('picker');
  const match = (m) => (kind === 'visual' ? m.kind === 'image' || m.kind === 'video' : m.kind === kind);
  const items = S.media.filter(match);
  const label = { image: 'Choose an image', audio: 'Choose an audio file', video: 'Choose a video', visual: 'Choose an image or a video' }[kind];
  $('picker-title').textContent = label;
  $('picker-body').innerHTML = `${quotaHtml()}${dropZone(kind)}
    ${items.length ? `<div class="media-grid">${items.map((m) => `<button type="button" class="mcard pickable" data-choose="${m.key}" style="padding:0;text-align:left;color:inherit"><div class="mprev">${thumb(m.key)}</div><div class="minfo"><span translate="no">${esc(m.name || m.key)}</span></div></button>`).join('')}</div>`
    : '<p class="empty">No files of this type yet.</p>'}`;
  dlg.showModal();
  return new Promise((resolve) => {
    pickerResolve = (k) => { pickerResolve = null; resolve(k); };
    dlg.addEventListener('close', () => { if (pickerResolve) { pickerResolve(null); } }, { once: true });
  });
}
$('picker').addEventListener('click', (e) => {
  const c = e.target.closest('[data-choose]');
  if (c) { pickerResolve?.(c.dataset.choose); $('picker').close(); }
  if (e.target.closest('[data-close]') || e.target === $('picker')) $('picker').close();
});

// ---------------- boot ----------------
function setPublicUrl() {
  const url = `${location.origin}/`;
  $('public-url').textContent = location.host;
  $('public-url').href = url;
  $('open-page').href = url;
}
async function boot() {
  $('copy-url').insertAdjacentHTML('afterbegin', svg(UI.copy));
  $('dev-desktop').innerHTML = svg(UI.desktop);
  $('dev-phone').innerHTML = svg(UI.mobile);
  $('pv-close').innerHTML = svg(UI.close);
  $('logout').innerHTML = svg(UI.logout);
  $('picker').querySelector('[data-close]').innerHTML = svg(UI.close);
  $('replay').innerHTML = svg(UI.replay);

  const me = await api('/api/me');
  Object.assign(S, { user: me.user, profile: me.profile, media: me.media, quota: me.quota, updatedAt: me.updatedAt, views: me.views || S.views });
  H.last = JSON.stringify(S.profile);
  $('undo').innerHTML = svg(UI.undo);
  $('redo').innerHTML = svg(UI.redo);
  setPublicUrl();
  $('open-page').insertAdjacentHTML('afterbegin', svg(UI.external));
  $('copy-url').addEventListener('click', async () => {
    const url = `${location.origin}/`;
    try { await navigator.clipboard.writeText(url); toast('Link copied.'); } catch { toast(url); }
  });

  // Load every card font once so the font tiles show real previews.
  const fl = document.createElement('link');
  fl.rel = 'stylesheet'; fl.href = fontUrl(FONT_NAMES);
  document.head.append(fl);

  const fromHash = location.hash.slice(1);
  if (PANELS.some(([k]) => k === fromHash)) S.panel = fromHash;
  renderNav();
  renderPanel();
  enterPanel();
  paintHistory();
  sendPreview(true);
}
await initI18n();
boot().catch((e) => { $('panel').innerHTML = `<p class="notice bad">${esc(e.message)}</p>`; });
