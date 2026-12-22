// Translations. The source text is English; public/i18n/<lang>.json maps each English text to its translation
// ("{0}" stands for a changing part). The dashboard is translated as it is drawn, by an observer: code only
// writes plain English. The public card never does that (the owner's own words must stay as typed): it calls tr().
export const LANGS = [
  ['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['de', 'Deutsch'], ['it', 'Italiano'], ['pt', 'Português'],
  ['nl', 'Nederlands'], ['pl', 'Polski'], ['tr', 'Türkçe'], ['ru', 'Русский'], ['ar', 'العربية'], ['hi', 'हिन्दी'],
  ['zh', '简体中文'], ['ja', '日本語'], ['ko', '한국어'],
];
const known = (l) => LANGS.some(([k]) => k === l);
let current = 'en';
let dict = new Map();
let patterns = [];
export const lang = () => current;

const quote = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function use(code, table) {
  current = code;
  dict = new Map(Object.entries(table));
  patterns = Object.entries(table).filter(([k]) => /\{\d\}/.test(k)).map(([k, v]) => {
    const order = [];
    const src = k.split(/(\{\d\})/).map((x) => { const m = /^\{(\d)\}$/.exec(x); if (!m) return quote(x); order.push(m[1]); return '([\\s\\S]*?)'; }).join('');
    return { re: new RegExp(`^${src}$`), v, order };
  }).sort((a, b) => b.re.source.length - a.re.source.length);
}
// Longest text first, so that a precise sentence always wins over a short one.
export function tr(text) {
  const s = String(text ?? '');
  const hit = dict.get(s);
  if (hit !== undefined) return hit;
  for (const p of patterns) {
    const m = p.re.exec(s);
    if (m) return p.v.replace(/\{(\d)\}/g, (_, n) => { const x = m[p.order.indexOf(n) + 1] ?? ''; return dict.get(x) ?? x; });
  }
  return s;
}

const preferred = () => (navigator.languages || [navigator.language || 'en']).map((l) => l.slice(0, 2).toLowerCase()).find(known) || 'en';
// kind: '' for the dashboard, 'card-' for the few texts of the public card.
export async function loadLang(code, kind = '') {
  const l = known(code) ? code : preferred();
  if (l === 'en') { use('en', {}); return; }
  try {
    const r = await fetch(`/i18n/${kind}${l}.json`);
    if (!r.ok) throw new Error(String(r.status));
    use(l, await r.json());
  } catch { use('en', {}); }
}

// ---------------- dashboard pages ----------------
export function setLang(code) { try { localStorage.setItem('lang', code); } catch {} location.reload(); }
const saved = () => { try { return localStorage.getItem('lang'); } catch { return null; } };

const ATTRS = ['placeholder', 'title', 'aria-label', 'data-tip', 'label'];
const done = new WeakMap(); // node → text already written, so that a translation is never translated again
function one(node, get, set, key) {
  const raw = get();
  if (!raw) return;
  const seen = done.get(node) || {};
  if (seen[key] === raw) return;
  const text = raw.replace(/\s+/g, ' ').trim();
  if (!/\p{L}/u.test(text)) return;
  const out = tr(text);
  if (out !== text) {
    const res = raw.match(/^\s*/)[0] + out + raw.match(/\s*$/)[0];
    seen[key] = res; done.set(node, seen);
    set(res);
  }
}
export function translateDom(root) {
  if (current === 'en' || !root) return;
  if (root.nodeType === 3) { if (!root.parentElement?.closest('[translate="no"], script, style, textarea')) one(root, () => root.data, (v) => { root.data = v; }, 't'); return; }
  if (root.nodeType !== 1 && root.nodeType !== 9) return;
  if (root.closest?.('[translate="no"]')) return;
  const w = document.createTreeWalker(root, 5, { acceptNode: (n) => (n.nodeType === 1 && (n.matches('script, style') || n.getAttribute('translate') === 'no') ? 2 : 1) });
  for (let n = w.currentNode; n; n = w.nextNode()) {
    if (n.nodeType === 3) { if (n.parentElement?.tagName !== 'TEXTAREA') one(n, () => n.data, (v) => { n.data = v; }, 't'); }
    else if (n.nodeType === 1) for (const a of ATTRS) if (n.hasAttribute(a)) one(n, () => n.getAttribute(a), (v) => n.setAttribute(a, v), a);
  }
}
export function langSelect(el) {
  el.innerHTML = LANGS.map(([k, n]) => `<option value="${k}"${k === current ? ' selected' : ''}>${n}</option>`).join('');
  el.addEventListener('change', () => setLang(el.value));
}
// Call once per page: loads the language, translates what is there, then everything added later.
export async function initI18n() {
  await loadLang(saved());
  const html = document.documentElement;
  html.lang = current;
  html.dir = current === 'ar' ? 'rtl' : 'ltr';
  document.title = tr(document.title);
  if (current !== 'en') {
    translateDom(document.body);
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach(translateDom);
        else if (m.type === 'characterData') translateDom(m.target);
        else if (!m.target.closest('[translate="no"]')) one(m.target, () => m.target.getAttribute(m.attributeName), (v) => m.target.setAttribute(m.attributeName, v), m.attributeName);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  document.querySelectorAll('.lang-select').forEach(langSelect);
  delete html.dataset.i18n;
}
