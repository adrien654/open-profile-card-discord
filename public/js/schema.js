// Shared by the Worker (validation) and the browser (defaults, option lists).

export const FONTS = {
  'Inter': { q: 'Inter:wght@400;500;700', stack: "'Inter', system-ui, sans-serif" },
  'Poppins': { q: 'Poppins:wght@400;500;700', stack: "'Poppins', system-ui, sans-serif" },
  'Montserrat': { q: 'Montserrat:wght@400;500;700', stack: "'Montserrat', system-ui, sans-serif" },
  'Manrope': { q: 'Manrope:wght@400;500;700', stack: "'Manrope', system-ui, sans-serif" },
  'Space Grotesk': { q: 'Space+Grotesk:wght@400;500;700', stack: "'Space Grotesk', system-ui, sans-serif" },
  'Sora': { q: 'Sora:wght@400;500;700', stack: "'Sora', system-ui, sans-serif" },
  'Orbitron': { q: 'Orbitron:wght@400;500;700', stack: "'Orbitron', 'Segoe UI', sans-serif" },
  'Bebas Neue': { q: 'Bebas+Neue', stack: "'Bebas Neue', Impact, 'Arial Narrow', sans-serif" },
  'Playfair Display': { q: 'Playfair+Display:wght@400;600;700', stack: "'Playfair Display', Georgia, serif" },
  'Roboto': { q: 'Roboto:wght@400;500;700', stack: "'Roboto', system-ui, sans-serif" },
  'Nunito': { q: 'Nunito:wght@400;600;700', stack: "'Nunito', system-ui, sans-serif" },
  'Quicksand': { q: 'Quicksand:wght@400;500;700', stack: "'Quicksand', system-ui, sans-serif" },
  'Rubik': { q: 'Rubik:wght@400;500;700', stack: "'Rubik', system-ui, sans-serif" },
  'Outfit': { q: 'Outfit:wght@400;500;700', stack: "'Outfit', system-ui, sans-serif" },
  'Oswald': { q: 'Oswald:wght@400;500;700', stack: "'Oswald', Impact, sans-serif" },
  'Exo 2': { q: 'Exo+2:wght@400;500;700', stack: "'Exo 2', system-ui, sans-serif" },
  'Audiowide': { q: 'Audiowide', stack: "'Audiowide', 'Segoe UI', sans-serif" },
  'Press Start 2P': { q: 'Press+Start+2P', stack: "'Press Start 2P', ui-monospace, monospace" },
  'VT323': { q: 'VT323', stack: "'VT323', ui-monospace, monospace" },
  'Pacifico': { q: 'Pacifico', stack: "'Pacifico', cursive" },
  'Caveat': { q: 'Caveat:wght@400;500;700', stack: "'Caveat', cursive" },
  'Cinzel': { q: 'Cinzel:wght@400;500;700', stack: "'Cinzel', Georgia, serif" },
  'Lora': { q: 'Lora:wght@400;500;700', stack: "'Lora', Georgia, serif" },
  'JetBrains Mono': { q: 'JetBrains+Mono:wght@400;500;700', stack: "'JetBrains Mono', ui-monospace, monospace" },
  'DM Mono': { q: 'DM+Mono:wght@400;500', stack: "'DM Mono', ui-monospace, Consolas, monospace" },
};
export const FONT_NAMES = Object.keys(FONTS);

export const fontUrl = (names) => {
  const fams = [...new Set(names)].filter((n) => FONTS[n]).map((n) => 'family=' + FONTS[n].q);
  return fams.length ? `https://fonts.googleapis.com/css2?${fams.join('&')}&display=swap` : '';
};

export const OPTIONS = {
  logoStyle: [['pixel', 'Arcade pixel'], ['minimal', 'Minimal type'], ['neon', 'Neon outline'], ['medallion', 'Medallion'], ['editorial', 'Mono editorial']],
  introAnim: [['blur', 'Blur to sharp'], ['letters', 'Letter by letter'], ['zoom', 'Soft zoom'], ['rise', 'Rising cascade'], ['glitch', 'Flicker'], ['wave', 'Wave'], ['scatter', 'Scattered letters'], ['spin', '3D rotation'], ['bounce', 'Bounce'], ['flip', 'Pivoting letters'], ['tracking', 'Tightening letters'], ['drop', 'Falling letters']],
  introExit: [['fade', 'Fade'], ['zoom', 'Fly through'], ['up', 'Curtain up'], ['split', 'Split open'], ['iris', 'Iris'], ['blur', 'Blurry dissolve']],
  reveal: [['none', 'None'], ['fade', 'Fade'], ['slide', 'Slide'], ['bounce', 'Bouncing zoom'], ['blur', 'Blur to sharp'], ['stagger', 'Cascade'], ['flip', '3D flip'], ['drop', 'Bouncing drop'], ['pop', 'Pop'], ['spin', 'Whirl'], ['zoomout', 'Zoom out'], ['swing', 'Swinging sign'], ['unfold', 'Unfold'], ['left', 'From the left'], ['right', 'From the right'], ['elastic', 'Elastic'], ['glitch', 'Glitch']],
  motion: [['none', 'Motionless'], ['tilt', '3D tilt'], ['float', 'Levitation'], ['sway', 'Sway'], ['parallax', 'Parallax'], ['magnet', 'Magnet'], ['breathe', 'Breathing'], ['tiltfloat', '3D tilt and levitation'], ['orbit', 'Orbit'], ['pendulum', 'Pendulum'], ['heartbeat', 'Heartbeat'], ['wobble', '3D floating']],
  blurFx: [['liquid', 'Liquid glass'], ['none', 'None'], ['frosted', 'Frosted glass'], ['halo', 'Coloured halo'], ['vignette', 'Soft vignette'], ['backdrop', 'Blurred background, sharp card'], ['focus', 'Focus on hover']],
  avatarShape: [['circle', 'Circle'], ['squircle', 'Very rounded'], ['rounded', 'Slightly rounded'], ['hexagon', 'Hexagon'], ['diamond', 'Diamond'], ['octagon', 'Octagon'], ['flower', 'Flower'], ['star', 'Star'], ['heart', 'Heart'], ['shield', 'Shield'], ['seal', 'Seal']],
  frame: [['none', 'None'], ['sakura', 'Sakura'], ['roses', 'Roses'], ['laurel', 'Golden laurels'], ['crown', 'Crown'], ['cat', 'Cat'], ['demon', 'Demon'], ['angel', 'Angel'], ['fire', 'Flames'], ['ice', 'Ice'], ['night', 'Moon and stars'], ['orbit', 'Planet'], ['hud', 'Futuristic'], ['headset', 'Gaming headset'], ['butterflies', 'Butterflies'], ['pixel', 'Pixel'], ['hearts', 'Hearts'], ['santa', 'Christmas'], ['pumpkin', 'Halloween'], ['bunny', 'Rabbit'], ['bubbles', 'Bubbles'], ['bolts', 'Lightning'], ['neon', 'Neon'], ['camera', 'Camera lens'], ['rainbow', 'Rainbow'], ['snowflakes', 'Snowflakes'], ['music', 'Music notes'], ['autumn', 'Autumn leaves'], ['confetti', 'Confetti'], ['fireflies', 'Fireflies'], ['comet', 'Comet'], ['ocean', 'Ocean'], ['lemon', 'Lemon'], ['candy', 'Candy'], ['lavender', 'Lavender'], ['royal', 'Royal'], ['crosshair', 'Crosshair'], ['coffee', 'Coffee'], ['forest', 'Forest'], ['film', 'Video'], ['gamepad', 'Video games'], ['gears', 'Gears'], ['dragon', 'Dragon'], ['wizard', 'Wizard'], ['fox', 'Fox'], ['bear', 'Bear'], ['ghosts', 'Ghosts']],
  frameFx: [['full', 'Strong'], ['soft', 'Soft'], ['none', 'None']],
  cardFrame: [['none', 'None'], ['deco', 'Golden art deco'], ['hud', 'Futuristic'], ['sakura', 'Sakura branches'], ['roses', 'Rose bush'], ['frost', 'Frost'], ['pixel', 'Pixel'], ['stars', 'Stars'], ['hearts', 'Hearts'], ['bolts', 'Lightning'], ['tape', 'Sticky tape'], ['notes', 'Music notes'], ['rainbow', 'Rainbow'], ['autumn', 'Autumn leaves'], ['snow', 'Snowflakes'], ['ocean', 'Ocean'], ['fire', 'Flames'], ['laurel', 'Golden laurels'], ['candy', 'Candy'], ['crosshair', 'Crosshair'], ['butterflies', 'Butterflies'], ['film', 'Video'], ['gears', 'Gears']],
  cardShape: [['rounded', 'Very round'], ['square', 'Square corners'], ['cut', 'Cut corners'], ['ticket', 'Ticket'], ['slant', 'Slanted edge']],
  cursorShape: [['system', 'System'], ['arrow', 'Arrow'], ['pixel', 'Pixel cross'], ['glow', 'Glowing dot'], ['star', 'Star'], ['ring', 'Ring'], ['heart', 'Heart'], ['crosshair', 'Crosshair'], ['diamond', 'Diamond'], ['dot', 'Small dot'], ['emoji', 'Emoji']],
  cursorFx: [['none', 'None'], ['trail', 'Smooth trail'], ['dots', 'Dots'], ['sparks', 'Sparks'], ['ring', 'Ring on click'], ['morph', 'Shape on links'], ['comet', 'Comet'], ['bubbles', 'Bubbles'], ['pixels', 'Pixels'], ['confetti', 'Confetti on click'], ['spotlight', 'Soft light'], ['hearts', 'Hearts'], ['snow', 'Snowflakes'], ['ribbon', 'Elastic ribbon'], ['notes', 'Music notes']],
  linksStyle: [['icons', 'Icons'], ['buttons', 'Buttons']],
  logoBoost: [['none', 'Normal'], ['shadow', 'Drop shadow'], ['dark', 'Dark pill'], ['light', 'Light pill']],
  nameFx: [['none', 'None'], ['shimmer', 'Passing shine'], ['glow', 'Pulsing glow'], ['gradient', 'Animated gradient'], ['rainbow', 'Rainbow'], ['wave', 'Wave'], ['typing', 'Typewriter'], ['glitch', 'Glitch'], ['neon', 'Flickering neon'], ['float', 'Floating'], ['bounce', 'Bouncing letters'], ['jelly', 'Jelly'], ['flip', 'Spinning letters'], ['focus', 'Focus'], ['decode', 'Decoding'], ['fire', 'Ember'], ['chrome', 'Chrome']],
  particles: [['none', 'None'], ['sakura', 'Sakura petals'], ['snow', 'Snow'], ['stars', 'Stars'], ['fireflies', 'Fireflies'], ['bubbles', 'Bubbles'], ['rain', 'Rain'], ['leaves', 'Autumn leaves'], ['hearts', 'Hearts'], ['embers', 'Embers'], ['confetti', 'Confetti'], ['dust', 'Golden dust'], ['notes', 'Music notes'], ['emoji', 'Emoji of your choice']],
  cardAlign: [['center', 'Centred'], ['left', 'Left']],
  nameCase: [['none', 'Normal'], ['upper', 'Uppercase'], ['lower', 'Lowercase']],
  cardShadow: [['none', 'None'], ['soft', 'Soft'], ['strong', 'Strong'], ['glow', 'Coloured glow']],
  iconShape: [['none', 'Icon only'], ['circle', 'Circle'], ['square', 'Rounded square'], ['outline', 'Outline']],
  badgeStyle: [['tile', 'Tile'], ['round', 'Round'], ['outline', 'Outline'], ['plain', 'Icon only'], ['label', 'With the name']],
  bannerType: [['none', 'None'], ['color', 'Colour'], ['gradient', 'Gradient'], ['image', 'Image']],
  status: [['none', 'None'], ['online', 'Online'], ['idle', 'Away'], ['dnd', 'Do not disturb'], ['streaming', 'Live'], ['offline', 'Offline']],
  bgPattern: [['none', 'None'], ['dots', 'Dots'], ['grid', 'Grid'], ['diagonal', 'Diagonals'], ['cross', 'Crosses'], ['hex', 'Hexagons'], ['waves', 'Waves']],
  bioFx: [['none', 'Still'], ['typing', 'Typewriter'], ['fade', 'Fade'], ['slide', 'Slide'], ['words', 'Word by word'], ['decode', 'Decoding']],
  fxBorder: [['none', 'None'], ['spin', 'Rotating light'], ['duo', 'Two comets'], ['rainbow', 'Rainbow'], ['pulse', 'Pulsing glow'], ['neon', 'Flickering neon']],
  fxShine: [['none', 'None'], ['sweep', 'Sweep'], ['double', 'Double reflection'], ['holo', 'Holographic']],
  fxAvatar: [['none', 'None'], ['ring', 'Glowing ring'], ['rainbow', 'Rainbow ring'], ['waves', 'Ripples'], ['glow', 'Pulsing halo'], ['float', 'Levitation'], ['spin', 'Spinning disc'], ['jelly', 'Jelly'], ['swing', 'Sway'], ['zoom', 'Zoom on hover']],
  fxLinks: [['none', 'Plain'], ['bounce', 'Bounce'], ['spin', 'Rotation'], ['shake', 'Shake'], ['zoom', 'Zoom'], ['flip', '3D flip'], ['glow', 'Glow']],
  fxIdle: [['none', 'None'], ['wave', 'Wave'], ['float', 'Floating'], ['pulse', 'Pulse'], ['twinkle', 'Flicker']],
  fxBg: [['none', 'Still'], ['zoom', 'Slow zoom'], ['drift', 'Drift'], ['breathe', 'Breathing'], ['sway', 'Roll']],
  fxOverlay: [['none', 'None'], ['aurora', 'Northern lights'], ['rays', 'Light rays'], ['orbs', 'Floating orbs'], ['grain', 'Film grain'], ['scanlines', 'CRT screen'], ['fog', 'Mist']],
  fxClick: [['none', 'None'], ['ripple', 'Ripple'], ['shock', 'Shockwave'], ['hearts', 'Hearts'], ['petals', 'Petals'], ['stars', 'Stars'], ['notes', 'Music notes'], ['confetti', 'Confetti'], ['emoji', 'Emoji of your choice']],
  fxCovers: [['none', 'Plain'], ['zoom', 'Zoom on hover'], ['vinyl', 'Spinning vinyl'], ['eq', 'Equaliser while playing'], ['tilt', 'Tilt on hover']],
  quality: [['auto', 'Automatic'], ['high', 'Maximum quality'], ['light', 'Lightweight']],
  tabAnim: [['none', 'Still'], ['typing', 'Typewriter'], ['scroll', 'Scrolling'], ['blink', 'Blinking'], ['bounce', 'Jumping letter'], ['spinner', 'Small animated circle'], ['sparkle', 'Stars']],
  tabSpeed: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']],
  bgType: [['gradient', 'Gradient'], ['solid', 'Solid'], ['image', 'Image'], ['video', 'Video']],
  layoutMode: [['card', 'Compact card'], ['long', 'Long page']],
  introMode: [['text', 'Text or emoji'], ['image', 'Imported logo']],
};
const keys = (k) => OPTIONS[k].map((o) => o[0]);

export const GRADIENTS = {
  obsidian: ['#000000', '#1d1d24'],
  lagoon: ['#0f3443', '#34e89e'],
  dusk: ['#1d2b64', '#f8cdda'],
  night: ['#0f0c29', '#302b63'],
  amber: ['#42275a', '#f5b83d'],
  frost: ['#8e9eab', '#eef2f3'],
  slate: ['#1c1f24', '#3a414d'],
  aurora: ['#060d24', '#1fb89a'],
  sakura: ['#2b1028', '#ff9ec4'],
  ocean: ['#020b1f', '#1e6fd9'],
  ember: ['#1a0500', '#ff5a1f'],
  forest: ['#07150c', '#4f7c45'],
  vapor: ['#1d0733', '#ff6ad5'],
  lemon: ['#141a00', '#d9eb2f'],
  lavender: ['#1e1833', '#b9a6ff'],
  chrome: ['#f2f4f7', '#8a93a3'],
  peach: ['#3a1c2a', '#ffb88c'],
  mint: ['#0b2b26', '#9ff7d8'],
  ruby: ['#14000a', '#d4145a'],
  galaxy: ['#0b0221', '#7b2ff7'],
  sand: ['#2b2118', '#e4c9a0'],
  glacier: ['#0a1c2e', '#c4f1ff'],
  candy: ['#6a11cb', '#ff8fd8'],
  sun: ['#7a1e00', '#ffd200'],
  steel: ['#10151c', '#607890'],
  matrix: ['#000000', '#0bd16a'],
};

export const CARD_ITEMS = [['avatar', 'Avatar'], ['name', 'Name'], ['status', 'Status'], ['details', 'Pronouns, location and time'], ['badges', 'Badges'], ['bio', 'Bio'], ['links', 'Links'], ['player', 'Audio player'], ['spotify', 'Spotify'], ['views', 'Number of views']];

// Spotify embed: only a content type and its 22-character ID are kept, never the pasted HTML.
// Accepts the embed <iframe> code, an open.spotify.com link or a spotify: URI.
export const SPOTIFY_TYPES = ['playlist', 'album', 'track', 'artist', 'episode', 'show'];
export function parseSpotify(input) {
  const s = String(input || '').trim().slice(0, 2000);
  const m = s.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(playlist|album|track|artist|episode|show)\/([A-Za-z0-9]{22})/)
    || s.match(/spotify:(playlist|album|track|artist|episode|show):([A-Za-z0-9]{22})/);
  return m ? { type: m[1], id: m[2] } : null;
}
export const spotifyEmbedUrl = (sp) => `https://open.spotify.com/embed/${sp.type}/${sp.id}?utm_source=generator&theme=0`;
// Items hidden until the owner turns them on.
const ITEM_OFF = new Set(['views']);

export const BADGES = [
  ['code', 'Development'], ['design', 'Design'], ['music', 'Music'], ['art', 'Illustration'],
  ['game', 'Video games'], ['photo', 'Photography'], ['video', 'Video'], ['stream', 'Streaming'],
  ['write', 'Writing'], ['study', 'Studies'], ['cube', '3D'], ['sport', 'Sport'],
  ['book', 'Reading'], ['coffee', 'Coffee'], ['heart', 'Volunteering'], ['star', 'Creator'], ['cat', 'Animals'], ['plane', 'Travel'],
  ['chef', 'Cooking'], ['anime', 'Anime'], ['shield', 'Moderation'], ['bot', 'Bots'], ['server', 'Servers'], ['mic', 'Voice'],
];

export const SECTION_TYPES = [
  ['about', 'About'], ['links', 'Links'], ['gallery', 'Gallery'], ['music', 'Music'], ['skills', 'Skills'],
  ['projects', 'Projects'], ['faq', 'FAQ'], ['contact', 'Contact'], ['poll', 'Poll'], ['quiz', 'Quiz'],
];

export const MEDIA_RE = /^[a-z0-9]{20}\.(png|jpg|webp|gif|mp3|ogg|wav|m4a|mp4|webm)$/;
export const USERNAME_RE = /^[a-z0-9_.-]{2,24}$/;
export const RESERVED = new Set(('api m js css fonts img icons assets static admin root login logout signup register dashboard ' +
  'preview profile auth index settings account help about support terms privacy legal www mail null undefined ' +
  'favicon robots sitemap discord app apps new edit user users u p _headers _redirects sp-player').split(' '));

export function rid(n = 10) {
  const a = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const b = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(b, (x) => a[x % 36]).join('');
}

// ---- small validators ----
const cut = (s, max) => { const a = Array.from(s); return a.length > max ? a.slice(0, max).join('') : s; };
const str = (v, max, d = '') => (typeof v === 'string' ? cut(v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ''), max) : d);
const line = (v, max, d = '') => str(v, max, d).replace(/[\r\n\t]+/g, ' ');
const num = (v, min, max, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };
const int = (v, min, max, d) => Math.round(num(v, min, max, d));
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const bool = (v, d) => (typeof v === 'boolean' ? v : d);
const color = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d);
const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const sid = (v) => (typeof v === 'string' && /^[a-z0-9]{4,16}$/.test(v) ? v : rid());

const timeZone = (v) => {
  if (typeof v !== 'string' || !/^[A-Za-z0-9_+\-/]{1,40}$/.test(v)) return '';
  try { new Intl.DateTimeFormat('en', { timeZone: v }); return v; } catch { return ''; }
};

export function safeUrl(v) {
  if (typeof v !== 'string') return '';
  let s = v.trim();
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#]|$)/i.test(s)) s = 'https://' + s; // "my-site.com" typed without https://
  if (!s || s.length > 500) return '';
  if (/^mailto:[^\s<>"]+@[^\s<>"]+$/i.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    if (u.username || u.password) return '';
    return u.href;
  } catch { return ''; }
}

export function defaultProfile(username = '') {
  return {
    v: 1,
    name: username,
    bio: '',
    avatar: '',
    badges: [],
    links: [],
    card: {
      items: CARD_ITEMS.map(([k]) => ({ k, on: !ITEM_OFF.has(k) })),
      font: 'Inter', shape: 'rounded', avatarShape: 'circle', blurFx: 'liquid',
      accent: '#ffffff', text: '#f5f5f7', surface: '#101014', opacity: 0.45, glassBlur: 4, nameFx: 'none',
      linksStyle: 'icons', logoBoost: 'none', bioFx: 'none', reveal: 'blur', motion: 'tilt',
      align: 'center', width: 400, radius: 26, pad: 24, gap: 14, avatarSize: 104, nameSize: 31, nameCase: 'none', nameSpacing: 0, bioSize: 15,
      borderWidth: 1, borderColor: '', shadow: 'soft', iconSize: 23, iconShape: 'none', badgeStyle: 'tile', badgeColor: '',
    },
    banner: { type: 'none', a: '#5865f2', b: '#eb459e', media: '', height: 120, overlap: true },
    status: { type: 'none', emoji: '', text: '' },
    details: { pronouns: '', location: '', clock: false, tz: '' },
    lang: '', css: '',
    bg: { type: 'gradient', preset: 'obsidian', a: '#000000', b: '#1d1d24', angle: 160, media: '', dim: 0, blur: 0, pattern: 'none', patternOpacity: 0.12, flow: false },
    intro: {
      enabled: true, mode: 'text', text: (Array.from(username)[0] || 'S').toUpperCase(), media: '',
      style: 'minimal', anim: 'blur', exit: 'fade', font: 'Inter', size: 88, color: '#ffffff', blur: 14, glitch: 4,
      hint: 'click to enter',
    },
    tab: { text: '', anim: 'none', speed: 'normal' },
    fx: { border: 'none', shine: 'none', avatar: 'none', links: 'none', idle: 'none', bg: 'none', overlay: 'none', click: 'none', covers: 'none', frame: 'none', cardFrame: 'none', frameFx: 'full', frameColor: '', cardFrameColor: '', frameMedia: '', color: '', emoji: '🎉', quality: 'auto' },
    particles: { type: 'none', amount: 40, speed: 'normal', color: '', emoji: '✨' },
    cursor: { shape: 'system', emoji: '✦', fx: 'none', color: '#ffffff' },
    audio: { enabled: false, tracks: [], autoplay: true, volume: 0.6, loop: true },
    spotify: { type: '', id: '', compact: false },
    layout: { mode: 'card', hint: true },
    sections: [],
  };
}

// Numbers of the poll answers: votes are stored under them. Polls saved before they existed use 0, 1, 2…
function pollIds(v, n) {
  const used = new Set();
  return Array.from({ length: n }, (_, i) => {
    let id = Array.isArray(v) ? v[i] : i;
    if (!Number.isInteger(id) || id < 0 || id > 2e9 || used.has(id)) id = Math.max(-1, ...used, ...arr(v, 8).filter(Number.isInteger)) + 1;
    used.add(id);
    return id;
  });
}

// drafts: unfinished entries are kept (dashboard). Visitors only get complete ones.
function cleanSectionData(type, d, m, link, drafts) {
  d = obj(d);
  const ready = (test) => (i) => drafts || test(i);
  switch (type) {
    case 'about': return { text: str(d.text, 2000) };
    case 'links': return { style: oneOf(d.style, ['grid', 'list'], 'list') };
    case 'gallery': return { items: arr(d.items, 24).map(obj).map((i) => ({ media: m(i.media), caption: line(i.caption, 120) })).filter((i) => i.media) };
    case 'music': return {};
    case 'skills': return { items: arr(d.items, 30).map(obj).map((i) => ({ name: line(i.name, 40), level: int(i.level, 0, 100, 50) })).filter(ready((i) => i.name)) };
    case 'projects': return { items: arr(d.items, 12).map(obj).map((i) => ({ title: line(i.title, 60), desc: str(i.desc, 300), url: link(i.url), media: m(i.media) })).filter(ready((i) => i.title)) };
    case 'faq': return { items: arr(d.items, 20).map(obj).map((i) => ({ q: line(i.q, 160), a: str(i.a, 800) })).filter(ready((i) => i.q)) };
    case 'contact': return { items: arr(d.items, 10).map(obj).map((i) => ({ label: line(i.label, 40), value: line(i.value, 120), url: link(i.url) })).filter(ready((i) => i.label || i.value)) };
    case 'poll': {
      const all = arr(d.options, 8).map((o) => line(o, 80)); const ids = pollIds(d.ids, all.length);
      const keep = all.map((o, i) => i).filter((i) => drafts || all[i].trim());
      return { question: line(d.question, 160), options: keep.map((i) => all[i]), ids: keep.map((i) => ids[i]) };
    }
    case 'quiz': return {
      questions: arr(d.questions, 10).map(obj).map((q) => {
        const all = arr(q.options, 6).map((o) => line(o, 80));
        const answer = int(q.answer, 0, Math.max(0, all.length - 1), 0);
        // Empty answers are left out: the right one is found again at its new place (-1 if it is the empty one).
        const keep = all.map((o, i) => i).filter((i) => drafts || all[i].trim());
        return { q: line(q.q, 160), options: keep.map((i) => all[i]), answer: drafts ? answer : keep.indexOf(answer) };
      }).filter(ready((q) => q.q && q.options.length >= 2 && q.answer >= 0)),
    };
    default: return {};
  }
}

// owned: Set of media keys belonging to the user (server side) or null (client side, pattern only).
// drafts: keeps unfinished links, questions, answers… so the owner finds them again. Never for visitors.
export function sanitizeProfile(input, username = '', owned = null, { drafts = false } = {}) {
  const D = defaultProfile(username);
  const p = obj(input);
  const m = (v) => (typeof v === 'string' && MEDIA_RE.test(v) && (!owned || owned.has(v)) ? v : '');
  const link = (v) => safeUrl(v) || (drafts ? line(v, 500).trim() : '');

  const card = obj(p.card);
  const seen = new Set();
  const items = arr(card.items, 20).map(obj)
    .filter((i) => CARD_ITEMS.some(([k]) => k === i.k) && !seen.has(i.k) && seen.add(i.k))
    .map((i) => ({ k: i.k, on: bool(i.on, true) }));
  for (const [k] of CARD_ITEMS) if (!seen.has(k)) items.push({ k, on: !ITEM_OFF.has(k) });

  const bg = obj(p.bg); const intro = obj(p.intro); const cur = obj(p.cursor);
  const audio = obj(p.audio); const layout = obj(p.layout); const spo = obj(p.spotify);
  const spOk = SPOTIFY_TYPES.includes(spo.type) && typeof spo.id === 'string' && /^[A-Za-z0-9]{22}$/.test(spo.id);
  const badgeKeys = BADGES.map((b) => b[0]);

  return {
    v: 1,
    name: line(p.name, 40, D.name),
    bio: str(p.bio, 300),
    avatar: m(p.avatar),
    badges: [...new Set(arr(p.badges, 12).filter((b) => badgeKeys.includes(b)))],
    links: arr(p.links, 30).map(obj).map((l) => ({
      id: sid(l.id),
      kind: oneOf(l.kind, ['app', 'custom'], 'custom'),
      app: line(l.app, 24),
      url: link(l.url),
      label: line(l.label, 40),
      icon: line(l.icon, 24),
      iconMedia: m(l.iconMedia),
    })).filter((l) => drafts || l.url),
    card: {
      items,
      font: oneOf(card.font, FONT_NAMES, D.card.font),
      shape: oneOf(card.shape, keys('cardShape'), D.card.shape),
      avatarShape: oneOf(card.avatarShape, keys('avatarShape'), D.card.avatarShape),
      blurFx: oneOf(card.blurFx, keys('blurFx'), D.card.blurFx),
      accent: color(card.accent, D.card.accent),
      text: color(card.text, D.card.text),
      surface: color(card.surface, D.card.surface),
      opacity: num(card.opacity, 0, 1, D.card.opacity),
      glassBlur: int(card.glassBlur, 0, 24, D.card.glassBlur),
      nameFx: oneOf(card.nameFx, keys('nameFx'), D.card.nameFx),
      linksStyle: oneOf(card.linksStyle, keys('linksStyle'), D.card.linksStyle),
      logoBoost: oneOf(card.logoBoost, keys('logoBoost'), D.card.logoBoost),
      bioFx: oneOf(card.bioFx, keys('bioFx'), D.card.bioFx),
      reveal: oneOf(card.reveal, keys('reveal'), D.card.reveal),
      motion: oneOf(card.motion, keys('motion'), D.card.motion),
      align: oneOf(card.align, keys('cardAlign'), D.card.align),
      width: int(card.width, 300, 640, D.card.width),
      radius: int(card.radius, 0, 60, D.card.radius),
      pad: int(card.pad, 12, 48, D.card.pad),
      gap: int(card.gap, 4, 32, D.card.gap),
      avatarSize: int(card.avatarSize, 64, 180, D.card.avatarSize),
      nameSize: int(card.nameSize, 18, 64, D.card.nameSize),
      nameCase: oneOf(card.nameCase, keys('nameCase'), D.card.nameCase),
      nameSpacing: int(card.nameSpacing, 0, 12, D.card.nameSpacing),
      bioSize: int(card.bioSize, 12, 22, D.card.bioSize),
      borderWidth: int(card.borderWidth, 0, 6, D.card.borderWidth),
      borderColor: color(card.borderColor, ''),
      shadow: oneOf(card.shadow, keys('cardShadow'), D.card.shadow),
      iconSize: int(card.iconSize, 16, 40, D.card.iconSize),
      iconShape: oneOf(card.iconShape, keys('iconShape'), D.card.iconShape),
      badgeStyle: oneOf(card.badgeStyle, keys('badgeStyle'), D.card.badgeStyle),
      badgeColor: color(card.badgeColor, ''),
    },
    bg: {
      type: oneOf(bg.type, keys('bgType'), D.bg.type),
      preset: oneOf(bg.preset, [...Object.keys(GRADIENTS), 'custom'], D.bg.preset),
      a: color(bg.a, D.bg.a), b: color(bg.b, D.bg.b),
      angle: int(bg.angle, 0, 360, D.bg.angle),
      media: m(bg.media),
      dim: num(bg.dim, 0, 0.9, D.bg.dim),
      blur: int(bg.blur, 0, 40, D.bg.blur),
      pattern: oneOf(bg.pattern, keys('bgPattern'), D.bg.pattern),
      patternOpacity: num(bg.patternOpacity, 0.02, 0.6, D.bg.patternOpacity),
      flow: bool(bg.flow, D.bg.flow),
    },
    banner: {
      type: oneOf(obj(p.banner).type, keys('bannerType'), D.banner.type),
      a: color(obj(p.banner).a, D.banner.a), b: color(obj(p.banner).b, D.banner.b),
      media: m(obj(p.banner).media),
      height: int(obj(p.banner).height, 60, 240, D.banner.height),
      overlap: bool(obj(p.banner).overlap, D.banner.overlap),
    },
    status: {
      type: oneOf(obj(p.status).type, keys('status'), D.status.type),
      emoji: line(obj(p.status).emoji, 8), text: line(obj(p.status).text, 80),
    },
    details: {
      pronouns: line(obj(p.details).pronouns, 30), location: line(obj(p.details).location, 40),
      clock: bool(obj(p.details).clock, false), tz: timeZone(obj(p.details).tz),
    },
    lang: /^[a-z]{2}$/.test(p.lang) ? p.lang : '',
    css: str(p.css, 6000),
    intro: {
      enabled: bool(intro.enabled, D.intro.enabled),
      mode: oneOf(intro.mode, keys('introMode'), D.intro.mode),
      text: line(intro.text, 24, D.intro.text),
      media: m(intro.media),
      style: oneOf(intro.style, keys('logoStyle'), D.intro.style),
      anim: oneOf(intro.anim, keys('introAnim'), D.intro.anim),
      exit: oneOf(intro.exit, keys('introExit'), D.intro.exit),
      font: oneOf(intro.font, FONT_NAMES, D.intro.font),
      size: int(intro.size, 24, 180, D.intro.size),
      color: color(intro.color, D.intro.color),
      blur: int(intro.blur, 0, 40, D.intro.blur),
      glitch: int(intro.glitch, 1, 10, D.intro.glitch),
      hint: line(intro.hint, 40, D.intro.hint),
    },
    particles: {
      type: oneOf(obj(p.particles).type, keys('particles'), D.particles.type),
      amount: int(obj(p.particles).amount, 5, 120, D.particles.amount),
      speed: oneOf(obj(p.particles).speed, keys('tabSpeed'), D.particles.speed),
      color: color(obj(p.particles).color, ''),
      emoji: line(obj(p.particles).emoji, 8, D.particles.emoji),
    },
    fx: {
      ...Object.fromEntries(Object.entries({ border: 'fxBorder', shine: 'fxShine', avatar: 'fxAvatar', links: 'fxLinks', idle: 'fxIdle', bg: 'fxBg', overlay: 'fxOverlay', click: 'fxClick', covers: 'fxCovers', frame: 'frame', cardFrame: 'cardFrame', frameFx: 'frameFx', quality: 'quality' })
        .map(([k, o]) => [k, oneOf(obj(p.fx)[k], keys(o), D.fx[k])])),
      color: color(obj(p.fx).color, ''),
      frameColor: color(obj(p.fx).frameColor, ''), cardFrameColor: color(obj(p.fx).cardFrameColor, ''),
      frameMedia: m(obj(p.fx).frameMedia),
      emoji: line(obj(p.fx).emoji, 8, D.fx.emoji),
    },
    tab: {
      text: line(obj(p.tab).text, 60, ''),
      anim: oneOf(obj(p.tab).anim, keys('tabAnim'), D.tab.anim),
      speed: oneOf(obj(p.tab).speed, keys('tabSpeed'), D.tab.speed),
    },
    cursor: {
      shape: oneOf(cur.shape, keys('cursorShape'), D.cursor.shape),
      emoji: line(cur.emoji, 4, D.cursor.emoji),
      fx: oneOf(cur.fx, keys('cursorFx'), D.cursor.fx),
      color: color(cur.color, D.cursor.color),
    },
    audio: {
      enabled: bool(audio.enabled, D.audio.enabled),
      autoplay: bool(audio.autoplay, D.audio.autoplay),
      loop: bool(audio.loop, D.audio.loop),
      volume: num(audio.volume, 0, 1, D.audio.volume),
      tracks: arr(audio.tracks, 10).map(obj).map((t) => ({
        id: sid(t.id), media: m(t.media), cover: m(t.cover),
        title: line(t.title, 80), artist: line(t.artist, 60),
        lyrics: str(t.lyrics, 8000), offset: int(t.offset, -15000, 15000, 0),
      })).filter((t) => t.media),
    },
    spotify: { type: spOk ? spo.type : '', id: spOk ? spo.id : '', compact: bool(spo.compact, false) },
    layout: { mode: oneOf(layout.mode, keys('layoutMode'), D.layout.mode), hint: bool(layout.hint, true) },
    sections: arr(p.sections, 20).map(obj).filter((s) => SECTION_TYPES.some(([t]) => t === s.type)).map((s) => ({
      id: sid(s.id), type: s.type, title: line(s.title, 60), on: bool(s.on, true), data: cleanSectionData(s.type, s.data, m, link, drafts),
    })),
  };
}

// Owner-entered LRC-style lyrics: "[mm:ss.xx] line". Lines without a timestamp are ignored.
export function parseLyrics(text) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    if (!stamps.length) continue;
    const words = raw.replace(/\[[^\]]*\]/g, '').trim();
    for (const s of stamps) {
      const ms = (+s[1] * 60 + +s[2]) * 1000 + (s[3] ? +s[3].padEnd(3, '0') : 0);
      out.push({ t: ms, line: words });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

