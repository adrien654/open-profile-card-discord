import { mountProfile } from './render.js';
import { sanitizeProfile } from './schema.js';
import { animateTitle } from './tabtitle.js';
import { loadLang, tr } from './i18n.js';

const host = document.getElementById('stage');
let current = null;
const mount = (payload, opts) => { current?.destroy(); current = mountProfile(host, payload, opts); };

if (new URLSearchParams(location.search).has('preview')) {
  // Live preview inside the dashboard: data comes from the parent window (same origin only).
  const ui = (() => { try { return localStorage.getItem('lang'); } catch { return ''; } })();
  let loaded = null;
  window.addEventListener('message', async (e) => {
    if (e.origin !== location.origin || e.source !== window.parent) return;
    const m = e.data || {};
    if (m.type === 'render') {
      const payload = { ...m.payload, profile: sanitizeProfile(m.payload.profile, m.payload.username) };
      const want = payload.profile.lang || ui || '';
      if (loaded !== want) { loaded = want; await loadLang(want, 'card-'); }
      mount(payload, { preview: true, skipIntro: !m.intro, instant: !m.animate });
    }
    if (m.type === 'replay') current?.replay();
  });
  window.parent.postMessage({ type: 'preview-ready' }, location.origin);
} else {
  const el = document.getElementById('card-data');
  if (el) {
    const data = JSON.parse(el.textContent);
    // Fills in settings the server may not send yet (a few seconds during an update): never a blank page.
    data.profile = sanitizeProfile(data.profile, data.username);
    await loadLang(data.profile.lang, 'card-');
    mount(data, {});
    roundFavicon(data.profile?.avatar);
    const pr = data.profile || {};
    animateTitle(pr.tab?.text || pr.name || data.username, pr.tab?.anim, pr.tab?.speed, (v) => { document.title = v; });
  } else {
    host.innerHTML = '<div class="pf-missing"><p>This profile does not exist.</p></div>';
  }
}

// Tab icon: the owner's photo cut into a circle (drawn once, from the already cached image).
function roundFavicon(key) {
  if (!key || !/^[a-z0-9]{20}\.[a-z0-9]{3,4}$/.test(key)) return;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    g.beginPath(); g.arc(32, 32, 32, 0, Math.PI * 2); g.clip();
    g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 64, 64);
    const link = document.querySelector('link[rel="icon"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }));
    link.type = 'image/png';
    link.href = c.toDataURL('image/png');
  };
  img.src = '/m/' + key;
}
