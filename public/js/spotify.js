// Compact Spotify block: the track list (title, artists, cover) comes from /api/spotify, which reads
// the Spotify Web API with the server's key. A click plays the track from its start through Spotify's
// official iFrame API: full track for visitors signed in to Spotify, Spotify's own extract otherwise.
// Without a server key (or if the API refuses), the Worker reads Spotify's public preview tags; if that fails
// too, the official embed player is shown instead.
import { spotifyEmbedUrl } from './schema.js';
import { tr } from './i18n.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dur = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const LOGO = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.6 14.4a.6.6 0 0 1-.9.2c-2.4-1.5-5.4-1.8-9-1a.6.6 0 1 1-.3-1.2c3.9-.9 7.3-.5 10 1.1.3.2.4.6.2.9Zm1.2-2.7a.8.8 0 0 1-1 .3c-2.7-1.7-6.9-2.2-10.2-1.2a.8.8 0 0 1-.4-1.5c3.7-1.1 8.4-.6 11.4 1.3.4.2.5.7.2 1.1Zm.1-2.8C14.7 9 9.4 8.8 6.3 9.7a.9.9 0 1 1-.5-1.8c3.5-1.1 9.4-.9 13.1 1.3a.9.9 0 1 1-1 1.7Z"/></svg>';

// Answers kept for the page's lifetime: the dashboard preview redraws the card at every change.
const memo = new Map();
function loadList(sp) {
  const k = `${sp.type}/${sp.id}`;
  if (!memo.has(k)) {
    memo.set(k, fetch(`/api/spotify/${k}`).then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.tracks?.length) throw new Error('spotify');
      return j;
    }).catch((e) => { memo.delete(k); throw e; }));
  }
  return memo.get(k);
}

export function embedHtml(sp) {
  return `<iframe class="pf-spotify" src="${esc(spotifyEmbedUrl(sp))}" height="${sp.compact ? 152 : 352}" title="Spotify" loading="lazy"
    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>`;
}

export function mountSpotify(box, sp, sig, coverFx = 'none') {
  if (!box || !sp?.id) return () => {};
  if (!['playlist', 'album', 'track', 'artist'].includes(sp.type)) { box.innerHTML = embedHtml(sp); return () => {}; }
  box.innerHTML = `<div class="pf-sp is-loading${sp.compact ? ' compact' : ''}${sp.type === 'track' ? ' single' : ''}" aria-busy="true">${'<div class="pf-sp-skel"><i></i><span></span></div>'.repeat(sp.type === 'track' ? 1 : sp.compact ? 3 : 5)}</div>`;
  let dead = false; let pending = '';
  const stop = () => { dead = true; };
  sig.signal.addEventListener('abort', stop);

  loadList(sp).then((j) => {
    if (dead) return;
    const total = Math.max(j.total || 0, j.tracks.length); const more = total - j.tracks.length;
    box.innerHTML = `<div class="pf-sp cov-${coverFx}${sp.compact ? ' compact' : ''}">
      <div class="pf-sp-head">${j.image ? `<img src="${esc(j.image)}" alt="" decoding="async">` : ''}
        <div class="pf-sp-meta"><strong>${esc(j.name)}</strong><small>${esc(tr(`Tracks: ${total}`))}</small></div>
        <button type="button" class="pf-sp-stop" hidden aria-label="${esc(tr('Stop'))}" data-tip="${esc(tr('Stop'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg></button>
        <a class="pf-sp-open" href="${esc(j.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(tr('Open in Spotify'))}" data-tip="${esc(tr('Open in Spotify'))}">${LOGO}</a></div>
      <ol class="pf-sp-list">${j.tracks.map((t, i) => `<li><button type="button" data-sp-track="${esc(t.id)}" aria-label="${esc(tr('Play'))} : ${esc(t.title)}, ${esc(t.artists)}">
        <span class="pf-sp-cov">${t.image ? `<img src="${esc(t.image)}" alt="" loading="lazy" decoding="async" width="36" height="36">` : `<span class="pf-sp-noimg">${i + 1}</span>`}<i class="pf-sp-eq" aria-hidden="true"><u></u><u></u><u></u></i></span>
        <span class="pf-sp-t"><b>${esc(t.title)}</b><small>${esc(t.artists)}</small></span><span class="pf-sp-d">${t.duration ? dur(t.duration) : ''}</span></button></li>`).join('')}
        ${more > 0 ? `<li><a class="pf-sp-more" href="${esc(j.url)}" target="_blank" rel="noopener noreferrer">${esc(tr('See the rest on Spotify'))} (+${more})</a></li>` : ''}</ol>
      <div class="pf-sp-now"></div></div>`;
    box.querySelector('.pf-sp-stop').addEventListener('click', () => close(), sig);
    prepare(j.tracks[0].id);
    box.querySelector('.pf-sp-list').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sp-track]');
      if (b) play(b);
    }, sig);
  }).catch(() => { if (!dead) box.innerHTML = embedHtml(sp); });

  // The player frame (/sp-player) is loaded ahead of time, collapsed, with the first track ready, once the
  // list is on screen: a click then only switches the track instead of loading Spotify's player first.
  // Stop removes the frame (the sound is cut at once) and a fresh one is prepared right after.
  let frame = null; let ready = false; let first = '';
  const nowEl = () => box.querySelector('.pf-sp-now');
  function makeFrame() {
    if (frame || dead || !first) return;
    frame = document.createElement('iframe');
    frame.className = 'pf-sp-frame';
    frame.src = '/sp-player';
    frame.title = 'Spotify';
    frame.allow = 'autoplay; encrypted-media';
    frame.tabIndex = -1;
    nowEl()?.replaceChildren(frame);
  }
  function close(rebuild = true) {
    pending = '';
    if (frame) { try { frame.contentWindow.postMessage({ type: 'sp-stop' }, location.origin); } catch {} frame.remove(); }
    frame = null; ready = false;
    const now = nowEl();
    if (now) { now.classList.remove('show'); now.replaceChildren(); }
    const st = box.querySelector('.pf-sp-stop');
    if (st) st.hidden = true;
    box.querySelectorAll('[data-sp-track].on').forEach((x) => x.classList.remove('on'));
    if (rebuild) setTimeout(makeFrame, 400);
  }
  function prepare(firstId) {
    first = `spotify:track:${firstId}`;
    const list = box.querySelector('.pf-sp');
    const io = new IntersectionObserver((en) => {
      if (!en.some((x) => x.isIntersecting)) return;
      io.disconnect();
      // Spotify's player is heavy: wait for an idle moment so it never cuts into the card's entrance.
      const t = setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(makeFrame, { timeout: 3000 }) : makeFrame()), 1500);
      sig.signal.addEventListener('abort', () => clearTimeout(t));
    });
    io.observe(list);
    sig.signal.addEventListener('abort', () => io.disconnect());
    list.addEventListener('pointerenter', makeFrame, { ...sig, once: true }); // hovering the list loads it at once
  }
  window.addEventListener('pagehide', () => close(false), sig);
  window.addEventListener('message', (e) => {
    if (!frame || e.source !== frame.contentWindow || e.origin !== location.origin) return;
    if (e.data?.type === 'sp-ready') {
      ready = true;
      if (pending) send(pending); else frame.contentWindow.postMessage({ type: 'sp-preload', uri: first }, location.origin);
    }
    if (e.data?.type === 'sp-error') {
      const id = (pending || first).split(':').pop();
      const now = nowEl();
      now.classList.add('show');
      now.innerHTML = `<p class="pf-sp-err">${esc(tr('Spotify player unavailable.'))} <a href="https://open.spotify.com/track/${esc(id)}" target="_blank" rel="noopener noreferrer">${esc(tr('Open in Spotify'))}</a></p>`;
      frame = null;
    }
  }, sig);
  const send = (uri) => { frame.contentWindow.postMessage({ type: 'sp-play', uri }, location.origin); pending = ''; };

  function play(btn) {
    if (btn.classList.contains('on') && frame) { close(); return; } // second click on the same track stops it
    const uri = `spotify:track:${btn.dataset.spTrack}`;
    box.querySelectorAll('[data-sp-track].on').forEach((x) => x.classList.remove('on'));
    btn.classList.add('on');
    nowEl().classList.add('show');
    box.querySelector('.pf-sp-stop').hidden = false;
    requestAnimationFrame(() => { // keep the chosen track above the player, scrolling only the list
      const list = box.querySelector('.pf-sp-list');
      const over = btn.offsetTop - list.offsetTop + btn.offsetHeight - (list.scrollTop + list.clientHeight - 88);
      if (over > 0) list.scrollBy({ top: over, behavior: 'smooth' });
    });
    pending = uri;
    if (!frame) { makeFrame(); return; }
    if (ready) send(uri);
  }
  return () => { stop(); close(false); };
}
