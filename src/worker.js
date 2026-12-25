import { sanitizeProfile, defaultProfile, USERNAME_RE, RESERVED, MEDIA_RE } from '../public/js/schema.js';
import { stripMetadata } from './strip.js';

const SESSION_TTL = 30 * 864e5;
const enc = new TextEncoder();

const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com", "img-src 'self' data: blob: https://i.scdn.co https://mosaic.scdn.co https://*.spotifycdn.com",
  "media-src 'self' blob:", "connect-src 'self'", "frame-src 'self' https://open.spotify.com", "frame-ancestors 'self'",
  "base-uri 'none'", "form-action 'self'", "object-src 'none'",
].join('; ');

const LIMITS = { image: 5e6, audio: 15e6, video: 30e6 };
const DB_LIMITS = { image: 5e6, audio: 12e6, video: 20e6 }; // without R2: a request may run 50 database queries at most
const MIME_EXT = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif',
  'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mp4': 'm4a',
  'video/mp4': 'mp4', 'video/webm': 'webm',
};
const EXT_MIME = Object.fromEntries(Object.entries(MIME_EXT).map(([m, e]) => [e, m]));

// ---------- helpers ----------
const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
const token = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const month = () => new Date().toISOString().slice(0, 7);
const intVar = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function json(data, status = 200, headers = {}) {
  const h = new Headers(headers);
  h.set('content-type', 'application/json; charset=utf-8');
  h.set('cache-control', 'no-store');
  return new Response(JSON.stringify(data), { status, headers: h });
}
const err = (status, error, extra = {}) => json({ error, ...extra }, status);
const redirect = (to, headers = {}) => new Response(null, { status: 302, headers: { location: to, 'cache-control': 'no-store', ...headers } });
const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function withSecurity(res, url) {
  const r = new Response(res.body, res);
  const h = r.headers;
  if (!h.has('content-security-policy')) h.set('content-security-policy', CSP);
  h.set('x-content-type-options', 'nosniff');
  h.set('referrer-policy', 'strict-origin-when-cross-origin');
  h.set('x-frame-options', 'SAMEORIGIN');
  h.set('permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  if (url.protocol === 'https:') h.set('strict-transport-security', 'max-age=31536000');
  return r;
}

function cookieName(url) { return url.protocol === 'https:' ? '__Host-sid' : 'sid'; }
function readCookie(req, name) {
  const c = req.headers.get('cookie') || '';
  for (const part of c.split(/;\s*/)) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1); // hex token: nothing to decode
  }
  return '';
}
const deviceName = (url) => (url.protocol === 'https:' ? '__Host-dev' : 'dev');
function sessionCookie(url, value, maxAge, name = cookieName(url)) {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

// The size is checked while reading: an oversized body is dropped at once instead of filling the memory.
async function readJson(req, max = 64e3) {
  const tooLarge = () => Object.assign(new Error('too large'), { status: 413 });
  if (Number(req.headers.get('content-length')) > max * 3) throw tooLarge(); // up to 3 bytes per character
  const dec = new TextDecoder();
  let t = ''; let size = 0;
  if (req.body) {
    const reader = req.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max * 3) { reader.cancel().catch(() => {}); throw tooLarge(); }
      t += dec.decode(value, { stream: true });
    }
    t += dec.decode();
  }
  if (t.length > max) throw tooLarge();
  let v;
  try { v = JSON.parse(t || '{}'); } catch { v = null; }
  if (!v || typeof v !== 'object') throw Object.assign(new Error('bad json'), { status: 400 });
  return v;
}

// Salt of the anonymous counters: the HASH_SALT secret, or a random value created once and kept in the database.
let saltMemo = '';
async function saltOf(env) {
  if (env.HASH_SALT) return env.HASH_SALT;
  if (!saltMemo) {
    await env.DB.prepare("INSERT OR IGNORE INTO settings (k, v) VALUES ('salt', ?)").bind(token()).run();
    saltMemo = (await env.DB.prepare("SELECT v FROM settings WHERE k = 'salt'").first()).v;
  }
  return saltMemo;
}
const salted = async (env, s) => sha256(`${await saltOf(env)}|${s}`);
// Counted in a single statement, so requests sent at the same time cannot slip past the limit. The key is
// hashed: no visitor's IP address is stored.
async function limited(env, key, max, windowMs) {
  const now = Date.now();
  const row = await env.DB.prepare(`INSERT INTO rate_limits (k, n, reset_at) VALUES (?1, 1, ?2)
    ON CONFLICT(k) DO UPDATE SET n = CASE WHEN reset_at < ?3 THEN 1 ELSE n + 1 END, reset_at = CASE WHEN reset_at < ?3 THEN ?2 ELSE reset_at END
    WHERE reset_at < ?3 OR n < ?4 RETURNING n`).bind(await salted(env, 'limit|' + key), now + windowMs, now, max).first();
  return !row;
}
const dropOldLimits = (env) => env.DB.prepare('DELETE FROM rate_limits WHERE reset_at < ?').bind(Date.now());
// One home or phone line owns a whole IPv6 /64 block (2^64 addresses): it counts as a single address.
function clientIp(req) {
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || 'local';
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [head, tail] = ip.toLowerCase().split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const full = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t];
  return full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

// ---------- single owner: one password opens the dashboard ----------
// The password set from the dashboard (table owner_auth, PBKDF2) wins; until then the OWNER_PASSWORD secret is used.
const ownerSecret = (env) => String(env.OWNER_PASSWORD || '');
const PBKDF2_ITER = 100000; // Workers' maximum
async function pbkdf2(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITER }, key, 256));
}
// Any other database error must fail: falling back would make the previous password valid again.
const ownerAuth = (env) => env.DB.prepare('SELECT salt, hash FROM owner_auth WHERE id = 1').first()
  .catch((e) => { if (/no such table/i.test(String(e?.message))) return null; throw e; });
// Identifies the current password without revealing it. Sessions are bound to it: any change signs every device out.
async function pwStamp(env) {
  const row = await ownerAuth(env);
  if (row) return 'db|' + row.hash;
  return ownerSecret(env).length >= 10 ? 'owner|' + ownerSecret(env) : '';
}
async function checkPassword(env, password) {
  if (!password || password.length > 200) return false;
  const row = await ownerAuth(env);
  if (row) return safeEqual(await pbkdf2(password, row.salt), row.hash);
  return safeEqual(await sha256('pw|' + password), await sha256('pw|' + ownerSecret(env)));
}
const sessionHash = async (env, t, stamp) => sha256(`${t}|${await sha256(stamp ?? await pwStamp(env))}`);

// ---------- e-mail (Cloudflare Email Routing "send_email" binding, free) ----------
// Recipients come from the CONFIRM_EMAILS secret (comma separated): never written in the code.
const confirmEmails = (env) => String(env.CONFIRM_EMAILS || '').split(',').map((e) => e.trim()).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)).slice(0, 4);
const maskEmail = (e) => { const [u, d] = e.split('@'); return u[0] + '•'.repeat(Math.max(3, Math.min(8, u.length - 1))) + '@' + d; };
const mailReady = (env) => !!env.MAILER && !!env.MAIL_FROM && confirmEmails(env).length > 0;
const b64 = (s) => btoa(String.fromCharCode(...enc.encode(s)));
async function sendMail(env, to, subject, text) {
  const from = String(env.MAIL_FROM);
  const raw = [
    `From: Card <${from}>`, `To: <${to}>`, `Subject: =?UTF-8?B?${b64(subject)}?=`,
    `Date: ${new Date().toUTCString()}`, `Message-ID: <${token(12)}@${from.split('@')[1]}>`,
    'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '',
    b64(text).replace(/.{76}/g, (line) => line + '\r\n'),
  ].join('\r\n');
  // Local dev server: written to a file. Never test for a method on env.MAILER itself: on Cloudflare the binding
  // is a remote object that seems to have every method, so such a test is always true and no e-mail leaves.
  if (env.DEV_SEND_MAIL) return env.DEV_SEND_MAIL(from, to, raw);
  const { EmailMessage } = await import('cloudflare:email');
  await env.MAILER.send(new EmailMessage(from, to, raw));
}

// ---------- code sent by e-mail ----------
// 8 digits: the "forgotten password" form is open to everybody, 6 could be guessed by insisting for months.
const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e8).padStart(8, '0');
const codeHash = async (env, id, code) => sha256('pwc|' + id + '|' + code + '|' + await saltOf(env));
// reset: code asked from the login page; otherwise from the dashboard. A try is used up before the code is
// compared, in one statement: five tries in all, even with requests sent at the same time.
async function checkCode(env, input, reset) {
  const code = String(input || '').replace(/\s+/g, '');
  const r = await env.DB.prepare(`UPDATE pw_requests SET attempts = attempts + 1
    WHERE expires_at > ? AND attempts < 5 AND ${reset ? 'email_idx = -1' : 'email_idx >= 0'} RETURNING *`).bind(Date.now()).first();
  if (!r) return { error: 'No pending request, or the code has expired.' };
  if (/^\d{8}$/.test(code) && safeEqual(await codeHash(env, r.id, code), r.code_hash)) return { request: r };
  const left = 5 - r.attempts;
  return { error: left > 0 ? `Wrong code. Tries left: ${left}.` : 'Wrong code. Request a new code.' };
}

async function getOwner(env) {
  const u = await env.DB.prepare('SELECT id, username FROM users ORDER BY created_at LIMIT 1').first();
  if (u) return u;
  let slug = String(env.OWNER_SLUG || 'me').trim().toLowerCase();
  if (!USERNAME_RE.test(slug) || RESERVED.has(slug)) slug = 'me';
  const id = token(12);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO users (id, username, created_at) VALUES (?, ?, ?)').bind(id, slug, now),
    env.DB.prepare('INSERT INTO profiles (user_id, data, updated_at) VALUES (?, ?, ?)').bind(id, JSON.stringify(defaultProfile(slug)), now),
  ]);
  return { id, username: slug };
}

// ---------- sessions ----------
async function getUser(req, env, url) {
  const t = readCookie(req, cookieName(url));
  if (!/^[a-f0-9]{64}$/.test(t)) return null;
  const stamp = await pwStamp(env);
  if (!stamp) return null;
  return env.DB.prepare('SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ? AND s.expires_at > ?')
    .bind(await sessionHash(env, t, stamp), Date.now()).first();
}
async function createSession(env, url, userId) {
  const t = token();
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    dropOldLimits(env),
    env.DB.prepare('INSERT INTO sessions (id_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(await sessionHash(env, t), userId, now + SESSION_TTL),
  ]);
  const h = new Headers();
  h.append('set-cookie', sessionCookie(url, t, SESSION_TTL / 1000));
  const id = token(16);
  h.append('set-cookie', sessionCookie(url, `${id}.${await salted(env, 'device|' + id)}`, 400 * 86400, deviceName(url)));
  return h;
}
// A browser that has already signed in keeps this marker. It gives no access: it only has its own count of login
// tries, so a stranger who uses up the site's tries cannot lock the owner out.
async function knownDevice(req, env, url) {
  const [id, sig] = readCookie(req, deviceName(url)).split('.');
  return /^[a-f0-9]{32}$/.test(id) && sig && safeEqual(sig, await salted(env, 'device|' + id)) ? id : '';
}

// ---------- data ----------
async function ownedMedia(env, userId) {
  const { results } = await env.DB.prepare('SELECT key FROM media WHERE user_id = ?').bind(userId).all();
  return new Set(results.map((r) => r.key));
}
// drafts: keeps what the owner has not finished yet (link without address, question without text…). Dashboard only.
async function loadProfile(env, user, { drafts = false } = {}) {
  const row = await env.DB.prepare('SELECT data FROM profiles WHERE user_id = ?').bind(user.id).first();
  let data = null;
  try { data = row ? JSON.parse(row.data) : null; } catch { data = null; }
  return sanitizeProfile(data || defaultProfile(user.username), user.username, await ownedMedia(env, user.id), { drafts });
}
// What visitors receive: everything the owner has hidden is left out, so it cannot be read in the page source.
function publicProfile(p) {
  const shown = (k) => p.card.items.some((i) => i.k === k && i.on);
  const sections = p.layout.mode === 'long' ? p.sections.filter((s) => s.on) : [];
  return {
    ...p, sections,
    bio: shown('bio') ? p.bio : '',
    badges: shown('badges') ? p.badges : [],
    links: shown('links') || sections.some((s) => s.type === 'links') ? p.links : [],
    spotify: shown('spotify') ? p.spotify : { ...p.spotify, type: '', id: '' },
    audio: p.audio.enabled ? p.audio : { ...p.audio, tracks: [] },
    bg: { ...p.bg, media: p.bg.type === 'image' || p.bg.type === 'video' ? p.bg.media : '' },
    intro: { ...p.intro, media: p.intro.enabled && p.intro.mode === 'image' ? p.intro.media : '' },
  };
}
async function voterHash(env, req, ownerId, sectionId) {
  return salted(env, `${clientIp(req)}|${req.headers.get('user-agent') || ''}|${ownerId}|${sectionId}`);
}
async function pollState(env, req, user, profile) {
  const polls = profile.sections.filter((s) => s.type === 'poll');
  if (!polls.length) return {};
  const { results } = await env.DB.prepare('SELECT section_id, option, COUNT(*) AS c FROM poll_votes WHERE owner_id = ? GROUP BY section_id, option').bind(user.id).all();
  const out = {};
  for (const s of polls) {
    // A vote is stored under the answer's own number (data.ids), so removing an answer never moves the others.
    const { ids } = s.data;
    const counts = ids.map((id) => results.find((r) => r.section_id === s.id && r.option === id)?.c || 0);
    const mine = await env.DB.prepare('SELECT option FROM poll_votes WHERE owner_id = ? AND section_id = ? AND voter_hash = ?')
      .bind(user.id, s.id, await voterHash(env, req, user.id, s.id)).first();
    out[s.id] = { counts, voted: mine && ids.includes(mine.option) ? ids.indexOf(mine.option) : null };
  }
  return out;
}
async function publicPayload(env, req, user) {
  const profile = publicProfile(await loadProfile(env, user));
  const showViews = profile.card.items.some((i) => i.k === 'views' && i.on);
  return {
    username: user.username, profile, polls: await pollState(env, req, user, profile),
    views: showViews ? (await viewStats(env, user.id, 0)).total : null,
  };
}

// ---------- views ----------
const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|embed|discord|whatsapp|telegram|skype|curl|wget|python|httpclient|headless|lighthouse/i;
const utcDay = (d = new Date()) => d.toISOString().slice(0, 10);

// One view per visitor per day. Bots, prefetches and the owner's own visits are ignored.
async function countView(req, env, url, owner) {
  const ua = req.headers.get('user-agent') || '';
  const purpose = `${req.headers.get('sec-purpose') || ''} ${req.headers.get('purpose') || ''}`;
  if (!ua || BOT_UA.test(ua) || /prefetch|prerender/i.test(purpose)) return;
  const me = await getUser(req, env, url);
  if (me && me.id === owner.id) return;
  const day = utcDay();
  const hash = await salted(env, `view|${day}|${owner.id}|${clientIp(req)}|${ua}`);
  // The browser's name can be made up: at most 10 of them per address and per day (people sharing one connection).
  if (await env.DB.prepare('SELECT 1 FROM view_seen WHERE hash = ?').bind(hash).first()) return;
  if (await limited(env, 'vw:' + clientIp(req), 10, 864e5)) return;
  const r = await env.DB.prepare('INSERT OR IGNORE INTO view_seen (hash, day) VALUES (?, ?)').bind(hash, day).run();
  if (!r.meta?.changes) return;
  const yesterday = utcDay(new Date(Date.now() - 864e5));
  await env.DB.batch([
    env.DB.prepare('INSERT INTO view_days (user_id, day, n) VALUES (?, ?, 1) ON CONFLICT(user_id, day) DO UPDATE SET n = n + 1').bind(owner.id, day),
    env.DB.prepare('DELETE FROM view_seen WHERE day < ?').bind(yesterday),
    dropOldLimits(env),
  ]);
}
async function viewStats(env, userId, days = 14) {
  const t = await env.DB.prepare('SELECT COALESCE(SUM(n), 0) AS total FROM view_days WHERE user_id = ?').bind(userId).first();
  if (!days) return { total: t.total };
  const from = utcDay(new Date(Date.now() - (days - 1) * 864e5));
  const { results } = await env.DB.prepare('SELECT day, n FROM view_days WHERE user_id = ? AND day >= ?').bind(userId, from).all();
  const list = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = utcDay(new Date(Date.now() - i * 864e5));
    list.push({ day, n: results.find((r) => r.day === day)?.n || 0 });
  }
  return { total: t.total, days: list };
}
const findUser = (env, name) => env.DB.prepare('SELECT id, username FROM users WHERE username = ?').bind(name).first();

// ---------- media ----------
function sniff(b) {
  const s = (o, str) => str.split('').every((ch, i) => b[o + i] === ch.charCodeAt(0));
  if (b[0] === 0x89 && s(1, 'PNG')) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (s(0, 'GIF8')) return 'image/gif';
  if (s(0, 'RIFF') && s(8, 'WEBP')) return 'image/webp';
  if (s(0, 'RIFF') && s(8, 'WAVE')) return 'audio/wav';
  if (s(0, 'OggS')) return 'audio/ogg';
  if (s(0, 'ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return 'audio/mpeg';
  if (s(4, 'ftyp')) return s(8, 'M4A ') || s(8, 'M4B ') ? 'audio/mp4' : 'video/mp4';
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'video/webm';
  return '';
}
// ---- where files live: R2 when it is turned on, otherwise the database (no payment method needed) ----
// D1 hands binary values back as long lists of numbers, so pieces are kept as base64 text, which decodes natively.
const PIECE = 1200000; // bytes, a multiple of 3; 1.6 MB once in base64
const toB64 = (u8) => {
  if (u8.toBase64) return u8.toBase64();
  let s = '';
  for (let i = 0; i < u8.length; i += 8190) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8190));
  return btoa(s);
};
const fromB64 = (s) => (Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
const dbStore = (env) => ({
  async put(key, buf) {
    for (let i = 0; i * PIECE < buf.byteLength; i++) {
      await env.DB.prepare('INSERT INTO media_chunks (key, i, data) VALUES (?, ?, ?)').bind(key, i, toB64(buf.subarray(i * PIECE, (i + 1) * PIECE))).run();
    }
  },
  async get(key, opts = {}) {
    const row = await env.DB.prepare('SELECT size, mime FROM media WHERE key = ? AND EXISTS (SELECT 1 FROM media_chunks WHERE key = ?)').bind(key, key).first();
    if (!row) return null;
    const { size } = row;
    const r = opts.range;
    const start = !r ? 0 : r.suffix !== undefined ? Math.max(0, size - r.suffix) : r.offset;
    if (start >= size) return null;
    const end = Math.min(size, r?.length !== undefined ? start + Math.max(1, r.length) : size);
    let pos = start;
    const stream = new ReadableStream({
      async pull(c) {
        const i = Math.floor(pos / PIECE);
        const p = await env.DB.prepare('SELECT data FROM media_chunks WHERE key = ? AND i = ?').bind(key, i).first();
        if (!p) { c.error(new Error('missing piece')); return; }
        const part = fromB64(p.data).subarray(pos - i * PIECE, end - i * PIECE);
        pos += part.byteLength;
        c.enqueue(part);
        if (pos >= end || !part.byteLength) c.close();
      },
    });
    let body = stream;
    if (globalThis.FixedLengthStream) { // Workers: keeps the content-length header
      const f = new FixedLengthStream(end - start);
      stream.pipeTo(f.writable).catch(() => {});
      body = f.readable;
    }
    return { size, body, httpMetadata: { contentType: row.mime }, range: r ? { offset: start, length: end - start } : undefined };
  },
  delete: (key) => env.DB.prepare('DELETE FROM media_chunks WHERE key = ?').bind(key).run(),
});
// Files sent before R2 was turned on stay in the database and are still found.
const readMedia = async (env, key, opts) => (env.MEDIA && await env.MEDIA.get(key, opts)) || dbStore(env).get(key, opts);
async function r2Usage(env) {
  const m = month();
  const row = await env.DB.prepare('SELECT writes, reads FROM r2_usage WHERE month = ?').bind(m).first();
  const total = await env.DB.prepare('SELECT COALESCE(SUM(size), 0) AS b FROM media').first();
  return { m, writes: row?.writes || 0, reads: row?.reads || 0, bytes: total.b };
}
async function quotaInfo(env, userId) {
  const u = await env.DB.prepare('SELECT COALESCE(SUM(size), 0) AS b, COUNT(*) AS n FROM media WHERE user_id = ?').bind(userId).first();
  const g = await r2Usage(env);
  const maxBytes = env.MEDIA ? intVar(env.R2_MAX_BYTES, 8e9) : 300e6; // a free D1 database holds 500 MB
  const maxWrites = intVar(env.R2_MAX_WRITES_MONTH, 8e5);
  return {
    enabled: true, mode: env.MEDIA ? 'r2' : 'db',
    used: u.b, files: u.n, quota: intVar(env.USER_QUOTA_BYTES, 60e6), maxFiles: 80,
    globalFull: g.bytes >= maxBytes * 0.98 || g.writes >= maxWrites,
    limits: env.MEDIA ? LIMITS : DB_LIMITS,
  };
}

async function uploadMedia(req, env, url, user) {
  const max = env.MEDIA ? LIMITS : DB_LIMITS;
  const kind = url.searchParams.get('kind');
  if (!Object.hasOwn(max, kind || '')) return err(400, 'Unknown media type.');
  const len = Number(req.headers.get('content-length'));
  if (!len) return err(411, 'Missing file size.');
  if (len > max[kind]) return err(413, `File too large: ${Math.round(max[kind] / 1e6)} MB maximum for this type.`);
  if (await limited(env, 'up:' + user.id, 40, 3600e3)) return err(429, 'Too many uploads. Try again in an hour.');

  const q = await quotaInfo(env, user.id);
  if (q.globalFull) return err(507, 'Uploads are paused: the service’s free storage limit is almost reached.');
  if (q.files >= q.maxFiles) return err(507, 'Maximum number of files reached. Delete one to continue.');
  if (q.used + len > q.quota) return err(507, `Personal space full (${Math.round(q.quota / 1e6)} MB). Delete media to continue.`);

  let buf = new Uint8Array(await req.arrayBuffer());
  if (buf.byteLength !== len || buf.byteLength > max[kind]) return err(400, 'Incomplete or too large file.');
  let finalMime = sniff(buf);
  if (kind === 'audio' && finalMime === 'video/mp4') finalMime = 'audio/mp4';
  if (kind === 'audio' && finalMime === 'video/webm') finalMime = 'audio/webm';
  const accepted = {
    image: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
    audio: ['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/webm'],
    video: ['video/mp4', 'video/webm'],
  }[kind];
  if (!accepted.includes(finalMime)) return err(415, 'Format not accepted. Images: PNG, JPG, WebP, GIF. Audio: MP3, OGG, WAV, M4A. Video: MP4, WebM.');
  buf = stripMetadata(buf, finalMime); // GPS position, device… are never published
  const ext = finalMime === 'audio/webm' ? 'webm' : MIME_EXT[finalMime];
  const key = token(10).slice(0, 20) + '.' + ext;
  if (!MEDIA_RE.test(key)) return err(500, 'Invalid key.');

  if (env.MEDIA) await env.DB.prepare('INSERT INTO r2_usage (month, writes, reads) VALUES (?, 1, 0) ON CONFLICT(month) DO UPDATE SET writes = writes + 1').bind(month()).run();
  await (env.MEDIA || dbStore(env)).put(key, buf, { httpMetadata: { contentType: finalMime } });
  const name = String(url.searchParams.get('name') || '').replace(/[^\p{L}\p{N} ._()-]/gu, '').slice(0, 80);
  await env.DB.prepare('INSERT INTO media (key, user_id, kind, mime, size, name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(key, user.id, kind, finalMime, buf.byteLength, name, Date.now()).run();
  return json({ media: { key, kind, mime: finalMime, size: buf.byteLength, name }, quota: await quotaInfo(env, user.id) }, 201);
}

async function serveMedia(req, env, ctx, key) {
  if (!MEDIA_RE.test(key)) return new Response('Not found', { status: 404 });
  const range = /^bytes=(\d*)-(\d*)$/.exec((req.headers.get('range') || '').trim());
  // Asked first: a deleted file must not be served any more, even if Cloudflare still has a copy in its cache.
  const size = (await env.DB.prepare('SELECT size FROM media WHERE key = ?').bind(key).first())?.size;
  if (!size) return new Response('Not found', { status: 404 });
  const cache = req.method === 'GET' && globalThis.caches?.default;
  const cacheKey = new URL(req.url).origin + '/m/' + key; // without "?…", which would bypass the cache
  if (cache && !range) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }
  // Partial reads (video and audio seeking). A range outside the file gets 416, a malformed one is ignored.
  let opts;
  if (range && (range[1] || range[2]) && !(range[1] && range[2] && +range[2] < +range[1])) {
    const offset = range[1] ? +range[1] : Math.max(0, size - +range[2]);
    if (offset >= size) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    const end = range[1] && range[2] ? Math.min(+range[2], size - 1) : size - 1;
    opts = { range: { offset, length: end - offset + 1 } };
  }
  if (env.MEDIA) {
    const m = month();
    const row = await env.DB.prepare('SELECT reads FROM r2_usage WHERE month = ?').bind(m).first();
    if ((row?.reads || 0) >= intVar(env.R2_MAX_READS_MONTH, 8e6)) return new Response('Media temporarily unavailable.', { status: 503 });
    await env.DB.prepare('INSERT INTO r2_usage (month, writes, reads) VALUES (?, 0, 1) ON CONFLICT(month) DO UPDATE SET reads = reads + 1').bind(m).run();
  }

  const obj = await readMedia(env, key, opts);
  if (!obj) return new Response('Not found', { status: 404 });
  const h = new Headers({
    'content-type': obj.httpMetadata?.contentType || EXT_MIME[key.split('.').pop()] || 'application/octet-stream',
    'cache-control': 'public, max-age=31536000, immutable',
    'accept-ranges': 'bytes',
    'content-disposition': 'inline',
    'content-security-policy': "default-src 'none'; sandbox",
    'cross-origin-resource-policy': 'same-origin',
  });
  if (opts) {
    const { offset, length } = opts.range;
    h.set('content-range', `bytes ${offset}-${offset + length - 1}/${obj.size}`);
    h.set('content-length', String(length));
    return new Response(obj.body, { status: 206, headers: h });
  }
  h.set('content-length', String(obj.size));
  const res = new Response(obj.body, { status: 200, headers: h });
  if (cache) ctx.waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}

// ---------- Spotify track list (Web API, client credentials) ----------
// Only the content set on the owner's card (or the owner, while editing) can be read: this is not an open proxy.
// The secret stays in the Worker; answers are cached for an hour.
let spToken = { value: '', exp: 0 };
const SP_IMG = /^https:\/\/(i\.scdn\.co|mosaic\.scdn\.co|[a-z0-9-]+\.spotifycdn\.com)\//;
const spImage = (imgs, min = 64) => {
  const list = (Array.isArray(imgs) ? imgs : []).filter((i) => i && SP_IMG.test(String(i.url)));
  if (!list.length) return '';
  const sorted = list.sort((a, b) => (a.width || 640) - (b.width || 640));
  return (sorted.find((i) => (i.width || 640) >= min) || sorted.at(-1)).url;
};
async function spotifyToken(env) {
  if (spToken.value && spToken.exp > Date.now() + 60e3) return spToken.value;
  const r = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { authorization: 'Basic ' + btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`), 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  if (!r.ok) throw Object.assign(new Error('token'), { status: r.status });
  const j = await r.json();
  spToken = { value: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return spToken.value;
}
async function spGet(env, p) {
  const r = await fetch('https://api.spotify.com/v1' + p, { headers: { authorization: 'Bearer ' + await spotifyToken(env) } });
  if (!r.ok) throw Object.assign(new Error('api'), { status: r.status });
  return r.json();
}
const spTrack = (t, fallbackImg = '') => (t && t.id && t.type !== 'episode' ? {
  id: t.id, title: String(t.name || '').slice(0, 120),
  artists: (t.artists || []).map((a) => a.name).join(', ').slice(0, 120),
  image: spImage(t.album?.images, 160) || fallbackImg, duration: Math.round((t.duration_ms || 0) / 1000),
} : null);

// Fallback when the Web API is not configured or refuses (403 since Spotify's 2026 rules): the link-preview
// tags (Open Graph) of Spotify's public pages, which robots.txt allows. The page of a playlist or album lists
// its first 30 tracks; each track page gives title, artist, duration and cover. Only the <head> is read.
const SP_PAGE_TRACKS = 30; // 1 page + 30 tracks + the API attempts stay under the 50 requests of the free plan
const unent = (s) => s.replace(/&(?:amp|lt|gt|quot|apos|#(\d{1,7})|#x([0-9a-f]{1,6}));/gi, (m, d, x) => {
  if (d || x) { const n = parseInt(d || x, d ? 10 : 16); return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''; }
  return { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" }[m.toLowerCase()];
});
async function spMeta(p) {
  const r = await fetch('https://open.spotify.com/' + p, { headers: { 'user-agent': 'link-preview/1.0' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok || !r.body) throw Object.assign(new Error('page'), { status: r.status });
  const reader = r.body.getReader(); const dec = new TextDecoder();
  let html = '';
  while (html.length < 120000 && !html.includes('</head>')) {
    const { done, value } = await reader.read();
    if (done) break;
    html += dec.decode(value, { stream: true });
  }
  reader.cancel().catch(() => {});
  const all = (k) => [...html.matchAll(new RegExp(`<meta (?:name|property)="${k}" content="([^"]*)"`, 'g'))].map((m) => unent(m[1]));
  return { all, one: (k) => all(k)[0] || '' };
}
const spMetaImage = (m) => { const u = m.one('og:image'); return SP_IMG.test(u) ? u : ''; };
async function spotifyFromPages(type, id) {
  const page = await spMeta(`${type}/${id}`);
  const ids = type === 'track' ? [id] : page.all('music:song').map((u) => /\/track\/([A-Za-z0-9]{22})$/.exec(u)?.[1]).filter(Boolean).slice(0, SP_PAGE_TRACKS);
  const tracks = (await Promise.all(ids.map(async (tid) => {
    try {
      const m = tid === id ? page : await spMeta('track/' + tid);
      const title = m.one('og:title');
      if (!title) return null;
      return {
        id: tid, title: title.slice(0, 120), artists: (m.one('music:musician_description') || m.one('og:description').split(' · ')[0]).slice(0, 120),
        // 640 px cover → the 300 px version of the same picture (same id, other size prefix)
        image: spMetaImage(m).replace('/ab67616d0000b273', '/ab67616d00001e02'), duration: Number(m.one('music:duration')) || 0,
      };
    } catch { return null; }
  }))).filter(Boolean);
  if (!tracks.length) throw Object.assign(new Error('page'), { status: 0 });
  const total = Number(/(\d+) (?:items|songs)/.exec(page.one('og:description'))?.[1]) || tracks.length;
  return { name: page.one('og:title'), image: spMetaImage(page), url: `https://open.spotify.com/${type}/${id}`, tracks, total: Math.max(total, tracks.length), source: 'pages', partial: tracks.length < ids.length };
}
async function spotifyList(req, env, url, ctx, type, id) {
  const owner = await getOwner(env);
  const saved = (await loadProfile(env, owner)).spotify;
  if (!(saved.type === type && saved.id === id)) {
    const me = await getUser(req, env, url);
    if (!me) return err(404, 'Content not shown on this card.');
  }
  const cache = globalThis.caches?.default;
  const key = new Request(`https://cache.invalid/spotify/v3/${type}/${id}`);
  const hit = cache && await cache.match(key);
  if (hit) return new Response(hit.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  if (await limited(env, 'sp:' + clientIp(req), 30, 600e3)) return err(429, 'Too many requests. Try again later.');
  const keyed = !!(env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET);
  try {
    let out;
    try { out = keyed ? await spotifyFromApi(env, type, id) : null; } catch (e) { console.warn('spotify api', e.message, e.status); }
    if (!out?.tracks.length) out = await spotifyFromPages(type, id);
    out.name = String(out.name || '').slice(0, 120);
    out.total = Math.max(out.total || 0, out.tracks.length);
    out.tracks = out.tracks.slice(0, 50);
    const body = JSON.stringify(out);
    if (cache) ctx.waitUntil(cache.put(key, new Response(body, { headers: { 'cache-control': `public, max-age=${out.partial ? 300 : out.source === 'pages' ? 21600 : 3600}` } })));
    return new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  } catch (e) {
    return err(502, e.status === 404 ? 'Spotify content not found or private.' : 'Spotify is not responding right now.', { status: e.status || 0, configured: keyed });
  }
}
async function spotifyFromApi(env, type, id) {
  let out;
  if (type === 'playlist') {
    const pl = await spGet(env, `/playlists/${id}?market=FR`);
    const img = spImage(pl.images, 300);
    const rows = pl.tracks?.items || pl.items?.items || [];
    out = { name: pl.name, image: img, url: `https://open.spotify.com/playlist/${id}`, tracks: rows.map((e) => spTrack(e.track || e.item)).filter(Boolean) };
  } else if (type === 'album') {
    const al = await spGet(env, `/albums/${id}?market=FR`);
    const img = spImage(al.images, 160);
    out = { name: al.name, image: spImage(al.images, 300), url: `https://open.spotify.com/album/${id}`, tracks: (al.tracks?.items || []).map((t) => spTrack(t, img)).filter(Boolean) };
  } else if (type === 'track') {
    const t = await spGet(env, `/tracks/${id}?market=FR`);
    out = { name: t.name, image: spImage(t.album?.images, 300), url: `https://open.spotify.com/track/${id}`, tracks: [spTrack(t)].filter(Boolean) };
  } else {
    const ar = await spGet(env, `/artists/${id}`);
    const top = await spGet(env, `/artists/${id}/top-tracks?market=FR`);
    out = { name: ar.name, image: spImage(ar.images, 300), url: `https://open.spotify.com/artist/${id}`, tracks: (top.tracks || []).map((t) => spTrack(t)).filter(Boolean) };
  }
  return out;
}

// ---------- API ----------
async function api(req, env, url, ctx) {
  const path = url.pathname;
  const method = req.method;
  if (method !== 'GET' && method !== 'HEAD' && req.headers.get('origin') !== url.origin) return err(403, 'Origin refused.');

  if (path === '/api/auth/login' && method === 'POST') {
    const b = await readJson(req);
    const password = String(b.password || '');
    if (!(await pwStamp(env))) return err(503, 'Access not set up: define the OWNER_PASSWORD secret (10 characters minimum).');
    const device = await knownDevice(req, env, url);
    if (device ? await limited(env, 'ld:' + device, 20, 900e3) : await limited(env, 'li:' + clientIp(req), 20, 900e3) || await limited(env, 'lg', 60, 900e3)) {
      return err(429, 'Too many attempts. Wait 15 minutes.');
    }
    if (!(await checkPassword(env, password))) return err(401, 'Wrong password.');
    const owner = await getOwner(env);
    return json({ ok: true }, 200, await createSession(env, url, owner.id));
  }
  // Forgotten password (login page): an 8-digit code is sent to every CONFIRM_EMAILS address (none is shown on
  // this public page), then code + new password. Marked email_idx = -1 so it cannot complete a dashboard change.
  if (path === '/api/auth/reset' && method === 'POST') {
    if (!mailReady(env)) return err(503, 'Reset by e-mail is not turned on on this server.');
    if (await limited(env, 'rs:' + clientIp(req), 3, 3600e3)) return err(429, 'Too many requests. Try again in an hour.');
    // Anti-spam: at most 4 confirmation e-mails per hour for the whole site (dashboard change + forgotten password).
    if (await limited(env, 'mail', 4, 3600e3)) return err(429, 'Limit reached: 4 e-mails per hour. Try again later.');
    const code = newCode();
    const id = token(12);
    await env.DB.batch([
      // A change already started from the dashboard is left alone: this form is public.
      env.DB.prepare('DELETE FROM pw_requests WHERE email_idx = -1 OR expires_at < ?').bind(Date.now()),
      env.DB.prepare('INSERT INTO pw_requests (id, code_hash, salt, hash, email_idx, attempts, expires_at) VALUES (?, ?, \'\', \'\', -1, 0, ?)')
        .bind(id, await codeHash(env, id, code), Date.now() + 15 * 60e3),
    ]);
    const text = `Hello,\n\nSomeone clicked “Forgot your password?” on the sign-in page of your card (${url.host}).\n\nReset code: ${code}\n\nIt is valid for 15 minutes. If this was not you, ignore this message: without the code your password cannot be changed.\n`;
    let sent = 0;
    for (const to of confirmEmails(env)) { try { await sendMail(env, to, 'Password reset code', text); sent++; } catch (e) { console.error('mail', e.message); } }
    if (!sent) { await env.DB.prepare('DELETE FROM pw_requests WHERE id = ?').bind(id).run(); return err(502, 'The e-mail could not be sent.'); }
    return json({ ok: true });
  }
  if (path === '/api/auth/reset/confirm' && method === 'POST') {
    if (await limited(env, 'rsc:' + clientIp(req), 10, 900e3)) return err(429, 'Too many attempts. Wait 15 minutes.');
    const b = await readJson(req);
    const next = String(b.next || '');
    if (next.length < 12 || next.length > 200) return err(400, 'The new password must have at least 12 characters.');
    const { error } = await checkCode(env, b.code, true);
    if (error) return err(400, error);
    const salt = token(16);
    await env.DB.batch([
      env.DB.prepare('INSERT OR REPLACE INTO owner_auth (id, salt, hash, updated_at) VALUES (1, ?, ?, ?)').bind(salt, await pbkdf2(next, salt), Date.now()),
      env.DB.prepare('DELETE FROM pw_requests'),
      env.DB.prepare('DELETE FROM sessions'),
    ]);
    const owner = await getOwner(env);
    return json({ ok: true }, 200, await createSession(env, url, owner.id));
  }
  if (path === '/api/auth/logout' && method === 'POST') {
    const t = readCookie(req, cookieName(url));
    if (/^[a-f0-9]{64}$/.test(t)) await env.DB.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(await sessionHash(env, t)).run();
    return json({ ok: true }, 200, { 'set-cookie': sessionCookie(url, '', 0) });
  }

  let m;
  if ((m = path.match(/^\/api\/public\/([a-z0-9_.-]{2,24})$/)) && method === 'GET') {
    const user = await findUser(env, m[1]);
    return user ? json(await publicPayload(env, req, user)) : err(404, 'Profile not found.');
  }
  if ((m = path.match(/^\/api\/poll\/([a-z0-9_.-]{2,24})\/([a-z0-9]{4,16})$/)) && method === 'POST') {
    const owner = await findUser(env, m[1]);
    if (!owner) return err(404, 'Profile not found.');
    const profile = await loadProfile(env, owner);
    const sec = profile.sections.find((s) => s.id === m[2] && s.type === 'poll' && s.on);
    const b = await readJson(req, 1000);
    const opt = b.option;
    if (!sec || !Number.isInteger(opt) || opt < 0 || opt >= sec.data.options.length) return err(400, 'Invalid vote.');
    if (await limited(env, 'pv:' + clientIp(req), 40, 864e5)) return err(429, 'Too many votes. Try again later.');
    // One vote per visitor. It can only be cast again if the answer chosen before has been removed since.
    const { ids } = sec.data;
    await env.DB.prepare(`INSERT INTO poll_votes (owner_id, section_id, voter_hash, option) VALUES (?, ?, ?, ?)
      ON CONFLICT(owner_id, section_id, voter_hash) DO UPDATE SET option = excluded.option WHERE poll_votes.option NOT IN (${ids.map(() => '?').join(', ')})`)
      .bind(owner.id, sec.id, await voterHash(env, req, owner.id, sec.id), ids[opt], ...ids).run();
    return json({ polls: await pollState(env, req, owner, profile) });
  }

  if ((m = path.match(/^\/api\/spotify\/(playlist|album|track|artist)\/([A-Za-z0-9]{22})$/)) && method === 'GET') {
    return spotifyList(req, env, url, ctx, m[1], m[2]);
  }

  // ---- authenticated ----
  const user = await getUser(req, env, url);
  if (!user) return err(401, 'Please sign in.');

  if (path === '/api/me' && method === 'GET') {
    const [profile, media, quota, meta, views] = await Promise.all([
      loadProfile(env, user, { drafts: true }),
      env.DB.prepare('SELECT key, kind, mime, size, name, created_at FROM media WHERE user_id = ? ORDER BY created_at DESC').bind(user.id).all(),
      quotaInfo(env, user.id),
      env.DB.prepare('SELECT updated_at FROM profiles WHERE user_id = ?').bind(user.id).first(),
      viewStats(env, user.id, 14),
    ]);
    return json({
      user, profile, media: media.results, quota, updatedAt: meta?.updated_at || null, views,
    });
  }
  if (path === '/api/profile' && method === 'PUT') {
    const b = await readJson(req, 300e3);
    if (!b.profile || typeof b.profile !== 'object' || Array.isArray(b.profile) || b.profile.v !== 1) return err(400, 'Missing or invalid profile.');
    const profile = sanitizeProfile(b.profile, user.username, await ownedMedia(env, user.id), { drafts: true });
    await env.DB.prepare('INSERT INTO profiles (user_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
      .bind(user.id, JSON.stringify(profile), Date.now()).run();
    return json({ profile });
  }
  // ---- appearance backups ----
  if (path === '/api/snapshots' && method === 'GET') {
    const r = await env.DB.prepare('SELECT id, label, created_at FROM snapshots WHERE user_id = ? ORDER BY created_at DESC LIMIT 20').bind(user.id).all();
    return json({ snapshots: r.results });
  }
  if (path === '/api/snapshots' && method === 'POST') {
    const b = await readJson(req, 300e3);
    if (!b.profile || typeof b.profile !== 'object' || Array.isArray(b.profile) || b.profile.v !== 1) return err(400, 'Missing or invalid profile.');
    const profile = sanitizeProfile(b.profile, user.username, await ownedMedia(env, user.id));
    const label = String(b.label || 'Backup').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 80) || 'Backup';
    const id = token(12);
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO snapshots (id, user_id, label, data, created_at) VALUES (?, ?, ?, ?, ?)').bind(id, user.id, label, JSON.stringify(profile), now),
      env.DB.prepare('DELETE FROM snapshots WHERE user_id = ? AND id NOT IN (SELECT id FROM snapshots WHERE user_id = ? ORDER BY created_at DESC LIMIT 20)').bind(user.id, user.id),
    ]);
    return json({ snapshot: { id, label, created_at: now } });
  }
  if ((m = path.match(/^\/api\/snapshots\/([a-f0-9]{24})$/))) {
    const row = await env.DB.prepare('SELECT id, label, data, created_at FROM snapshots WHERE id = ? AND user_id = ?').bind(m[1], user.id).first();
    if (!row) return err(404, 'Backup not found.');
    if (method === 'GET') {
      const profile = sanitizeProfile(JSON.parse(row.data), user.username, await ownedMedia(env, user.id));
      return json({ snapshot: { id: row.id, label: row.label, created_at: row.created_at, profile } });
    }
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM snapshots WHERE id = ? AND user_id = ?').bind(m[1], user.id).run();
      return json({ ok: true });
    }
  }
  if (path === '/api/media' && method === 'POST') return uploadMedia(req, env, url, user);
  if ((m = path.match(/^\/api\/media\/([a-z0-9]{20}\.[a-z0-9]{3,4})$/)) && method === 'DELETE') {
    const row = await env.DB.prepare('SELECT key FROM media WHERE key = ? AND user_id = ?').bind(m[1], user.id).first();
    if (!row) return err(404, 'Media not found.');
    if (env.MEDIA) await env.MEDIA.delete(row.key);
    await dbStore(env).delete(row.key);
    await env.DB.prepare('DELETE FROM media WHERE key = ?').bind(row.key).run();
    return json({ ok: true, quota: await quotaInfo(env, user.id) });
  }
  // Password change: current password + new one, then an 8-digit code sent to one of the CONFIRM_EMAILS addresses.
  if (path === '/api/account/password' && method === 'GET') {
    return json({ ready: mailReady(env), emails: confirmEmails(env).map(maskEmail), source: (await ownerAuth(env)) ? 'dashboard' : 'secret' });
  }
  if (path === '/api/account/password/request' && method === 'POST') {
    if (!mailReady(env)) return err(503, 'E-mail is not set up on the server yet.');
    const b = await readJson(req);
    const emails = confirmEmails(env);
    const idx = Number(b.email);
    const next = String(b.next || '');
    if (!Number.isInteger(idx) || idx < 0 || idx >= emails.length) return err(400, 'Choose the confirmation address.');
    if (await limited(env, 'pwr:' + user.id, 5, 3600e3)) return err(429, 'Too many requests. Try again in an hour.');
    if (!(await checkPassword(env, String(b.current || '')))) return err(401, 'Wrong current password.');
    if (next.length < 12 || next.length > 200) return err(400, 'The new password must have at least 12 characters.');
    if (await checkPassword(env, next)) return err(400, 'The new password is the same as the current one.');
    // Anti-spam: at most 4 confirmation e-mails per hour for the whole site (dashboard change + forgotten password).
    if (await limited(env, 'mail', 4, 3600e3)) return err(429, 'Limit reached: 4 e-mails per hour. Try again later.');
    const code = newCode();
    const salt = token(16);
    const id = token(12);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM pw_requests'),
      env.DB.prepare('INSERT INTO pw_requests (id, code_hash, salt, hash, email_idx, attempts, expires_at) VALUES (?, ?, ?, ?, ?, 0, ?)')
        .bind(id, await codeHash(env, id, code), salt, await pbkdf2(next, salt), idx, Date.now() + 15 * 60e3),
    ]);
    try {
      await sendMail(env, emails[idx], 'Confirmation code: password change',
        `Hello,\n\nA password change for your card (${url.host}) was requested from the dashboard.\n\nConfirmation code: ${code}\n\nIt is valid for 15 minutes. If this was not you, ignore this message: your current password stays the same.\n`);
    } catch (e) {
      console.error('mail', e.message);
      await env.DB.prepare('DELETE FROM pw_requests').run();
      return err(502, 'The e-mail could not be sent. Check the Email Routing setup.');
    }
    return json({ ok: true, sentTo: maskEmail(emails[idx]) });
  }
  if (path === '/api/account/password/confirm' && method === 'POST') {
    const b = await readJson(req);
    const { request: r, error } = await checkCode(env, b.code, false);
    if (error) return err(400, error);
    await env.DB.batch([
      env.DB.prepare('INSERT OR REPLACE INTO owner_auth (id, salt, hash, updated_at) VALUES (1, ?, ?, ?)').bind(r.salt, r.hash, Date.now()),
      env.DB.prepare('DELETE FROM pw_requests'),
      env.DB.prepare('DELETE FROM sessions'),
    ]);
    // every other device is signed out; this one gets a fresh session
    return json({ ok: true }, 200, await createSession(env, url, user.id));
  }
  if (path === '/api/account/slug' && method === 'POST') {
    const b = await readJson(req);
    const slug = String(b.slug || '').trim().toLowerCase();
    if (!USERNAME_RE.test(slug)) return err(400, 'Address: 2 to 24 characters, lowercase letters, digits, dot, hyphen or underscore.');
    if (RESERVED.has(slug)) return err(400, 'This address is reserved by the site.');
    const other = await findUser(env, slug);
    if (other && other.id !== user.id) return err(409, 'This address is already in use.');
    await env.DB.prepare('UPDATE users SET username = ? WHERE id = ?').bind(slug, user.id).run();
    return json({ username: slug });
  }
  return err(404, 'Unknown route.');
}

// ---------- pages ----------
const asset = (env, url, path) => env.ASSETS.fetch(new Request(url.origin + path.replace(/^\/+/, '/')));

// The owner's card lives at the site root; /<slug> only redirects there (old links keep working).
async function profilePage(req, env, url, name) {
  const user = name ? await findUser(env, name) : await getOwner(env);
  if (!user) {
    const r = await asset(env, url, '/404');
    return new Response(r.body, { status: 404, headers: r.headers });
  }
  if (url.pathname !== '/') return redirect('/');
  // Right after installation there is nothing to show yet: the first visit leads to the sign-in page.
  const saved = await env.DB.prepare('SELECT p.updated_at > u.created_at AS ok FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = ?').bind(user.id).first();
  if (!saved?.ok) return redirect('/admin');
  await countView(req, env, url, user);
  const payload = await publicPayload(env, req, user);
  const html = await (await asset(env, url, '/profile')).text();
  const p = payload.profile;
  const data = JSON.stringify(payload).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, (c) => (c === '\u2028' ? '\\u2028' : '\\u2029'));
  // Replacements are functions: given as text, a "$'" or "$&" typed by the owner would be read as a pattern.
  const out = html
    .replace('<title>Card</title>', () => `<title>${escHtml(p.tab.text || p.name || user.username)}</title>
<meta name="description" content="${escHtml(p.bio.slice(0, 160))}">
<meta property="og:title" content="${escHtml(p.name || user.username)}">
<meta property="og:description" content="${escHtml(p.bio.slice(0, 160))}">`)
    .replace('<link rel="icon" href="/favicon.svg" type="image/svg+xml">', () => p.avatar ? `<link rel="icon" href="/m/${escHtml(p.avatar)}">` : '<link rel="icon" href="/favicon.svg" type="image/svg+xml">')
    .replace('<!--DATA-->', () => `<script id="card-data" type="application/json">${data}</script>`);
  return new Response(out, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

// Frame that hosts Spotify's iFrame API (it needs 'unsafe-eval'): kept apart from the card, no user data.
const SP_PLAYER_CSP = [
  "default-src 'none'", "script-src 'self' 'unsafe-eval' https://open.spotify.com https://embed-cdn.spotifycdn.com",
  "frame-src https://open.spotify.com", "connect-src https://*.spotify.com https://*.spotifycdn.com",
  "style-src 'unsafe-inline'", "img-src https: data:", "frame-ancestors 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ');
const SP_PLAYER_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<title>Spotify</title><style>html,body{margin:0;background:transparent;overflow:hidden}#host,iframe{display:block;width:100%;height:80px;border:0;border-radius:10px}</style>
</head><body><div id="host"></div><script src="/js/sp-player.js"></script></body></html>`;

async function route(req, env, url, ctx) {
  const path = url.pathname;
  if (path === '/sp-player' && req.method === 'GET') {
    return new Response(SP_PLAYER_HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'content-security-policy': SP_PLAYER_CSP } });
  }
  if (path.startsWith('/api/')) {
    try { return await api(req, env, url, ctx); } catch (e) {
      if (e.status) return err(e.status, e.status === 413 ? 'Request too large.' : 'Invalid request.');
      throw e;
    }
  }
  if (path.startsWith('/m/') && (req.method === 'GET' || req.method === 'HEAD')) return serveMedia(req, env, ctx, path.slice(3));
  if (path === '/' && req.method === 'GET') return profilePage(req, env, url, '');
  if (path === '/admin' || path === '/admin/') {
    if (await getUser(req, env, url)) return redirect('/dashboard');
    const r = await asset(env, url, '/');
    return new Response(r.body, { status: r.status, headers: { ...Object.fromEntries(r.headers), 'cache-control': 'no-store' } });
  }
  if (path === '/dashboard') {
    if (!(await getUser(req, env, url))) return redirect('/admin');
    return asset(env, url, '/dashboard');
  }
  const seg = /^\/([A-Za-z0-9_.-]{2,24})\/?$/.exec(path);
  if (seg && req.method === 'GET' && !RESERVED.has(seg[1].toLowerCase())) return profilePage(req, env, url, seg[1].toLowerCase());
  const r = await asset(env, url, path);
  if (r.status !== 404) return r;
  const nf = await asset(env, url, '/404');
  return new Response(nf.body, { status: 404, headers: nf.headers });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    // Never serve the site (login, session cookie) over plain HTTP, except on the local dev server.
    if (url.protocol === 'http:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname)) {
      url.protocol = 'https:';
      return new Response(null, { status: 301, headers: { location: url.href } });
    }
    try {
      return withSecurity(await route(req, env, url, ctx), url);
    } catch (e) {
      console.error(e);
      return withSecurity(err(500, 'Internal server error.'), url);
    }
  },
};
