// Runs inside /sp-player, a small same-origin frame of the card. Spotify's official iFrame API needs
// 'unsafe-eval', so it lives here (no user data, its own CSP) instead of on the card page.
// The card sends { type: 'sp-play', uri } after a click. One controller only: a new click replaces the
// current track (it never adds a second player), and the track starts from 0:00.
let api = null;
let ctrl = null;
let creating = false;
let loaded = '';   // URI currently loaded in the controller
let wanted = '';   // URI to play as soon as the controller is ready
const parentOrigin = location.origin;
const tell = (msg) => parent.postMessage(msg, parentOrigin);

function start() {
  if (!ctrl || !wanted) return;
  if (loaded !== wanted) { loaded = wanted; ctrl.loadUri(wanted, false, 0); return; } // 'ready' fires again once loaded
  ctrl.play();
  wanted = '';
}

// Builds the controller with a track loaded but not playing, so the first click starts quickly.
function create(uri) {
  if (!api || creating || ctrl) return;
  creating = true;
  loaded = uri;
  api.createController(document.getElementById('host'), { uri, width: '100%', height: 80 }, (c) => {
    ctrl = c;
    c.addListener('ready', start);
    setTimeout(start, 1200); // a click made while the controller was being built, if 'ready' came before the listener
  });
}

function play(uri) {
  wanted = uri;
  if (ctrl) { start(); return; }
  create(uri); // the latest click is played once the controller is ready
}

window.onSpotifyIframeApiReady = (a) => {
  api = a;
  tell({ type: 'sp-ready' });
  if (wanted) play(wanted);
};
window.addEventListener('message', (e) => {
  if (e.origin !== parentOrigin || e.source !== parent) return;
  if (e.data?.type === 'sp-preload' && /^spotify:track:[A-Za-z0-9]{22}$/.test(e.data.uri)) create(e.data.uri);
  if (e.data?.type === 'sp-play' && /^spotify:track:[A-Za-z0-9]{22}$/.test(e.data.uri)) play(e.data.uri);
  if (e.data?.type === 'sp-stop' && ctrl) { wanted = ''; ctrl.pause(); }
});
const s = document.createElement('script');
s.src = 'https://open.spotify.com/embed/iframe-api/v1';
s.async = true;
s.onerror = () => tell({ type: 'sp-error' });
document.head.append(s);
