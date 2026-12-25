// Local dev server without dependencies: runs src/worker.js on Node with
// D1 emulated by node:sqlite, R2 by a folder, and static assets from public/.
import http from 'node:http';
import { readFile, writeFile, mkdir, rm, stat } from 'node:fs/promises';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = process.env.DEV_DATA_DIR ? path.resolve(process.env.DEV_DATA_DIR) : path.join(root, '.dev-data');
const mediaDir = path.join(dataDir, 'media');
await mkdir(mediaDir, { recursive: true });

// ---- optional local secrets (.dev.vars, same format as wrangler) ----
const vars = {};
const varsFile = path.join(root, '.dev.vars');
if (existsSync(varsFile)) {
  for (const l of readFileSync(varsFile, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/.exec(l);
    if (m) vars[m[1]] = m[2];
  }
}
// Environment variables override .dev.vars for these keys (handy for one-off tests).
for (const k of ['HASH_SALT', 'OWNER_PASSWORD', 'OWNER_SLUG', 'CONFIRM_EMAILS']) if (process.env[k]) vars[k] = process.env[k];

// ---- D1 shim ----
const sqlite = new DatabaseSync(path.join(dataDir, 'dev.sqlite'));
sqlite.exec('PRAGMA foreign_keys = ON;');
// Apply each migration once, like `wrangler d1 migrations apply`.
sqlite.exec('CREATE TABLE IF NOT EXISTS d1_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
const applied = new Set(sqlite.prepare('SELECT name FROM d1_migrations').all().map((r) => r.name));
for (const f of readdirSync(path.join(root, 'migrations')).filter((f) => f.endsWith('.sql')).sort()) {
  if (applied.has(f)) continue;
  sqlite.exec(readFileSync(path.join(root, 'migrations', f), 'utf8'));
  sqlite.prepare('INSERT INTO d1_migrations (name, applied_at) VALUES (?, ?)').run(f, new Date().toISOString());
}

class Stmt {
  constructor(sql, args = []) { this.sql = sql; this.args = args; }
  bind(...args) { return new Stmt(this.sql, args); }
  #norm() { return this.args.map((a) => (a === undefined ? null : typeof a === 'boolean' ? Number(a) : a)); }
  async first() { return sqlite.prepare(this.sql).get(...this.#norm()) ?? null; }
  async all() { return { results: sqlite.prepare(this.sql).all(...this.#norm()).map((r) => ({ ...r })) }; }
  async run() { const r = sqlite.prepare(this.sql).run(...this.#norm()); return { meta: { changes: r.changes } }; }
  runSync() { return sqlite.prepare(this.sql).run(...this.#norm()); }
}
const DB = {
  prepare: (sql) => new Stmt(sql),
  async batch(stmts) {
    sqlite.exec('BEGIN');
    try { const out = stmts.map((s) => s.runSync()); sqlite.exec('COMMIT'); return out; } catch (e) { sqlite.exec('ROLLBACK'); throw e; }
  },
};

// ---- R2 shim ----
const safeKey = (k) => { if (!/^[a-z0-9]{20}\.[a-z0-9]{3,4}$/.test(k)) throw new Error('bad key'); return path.join(mediaDir, k); };
const MEDIA = {
  async put(key, body, opts = {}) {
    await writeFile(safeKey(key), Buffer.from(body instanceof Uint8Array ? body : new Uint8Array(body)));
    await writeFile(safeKey(key) + '.meta', JSON.stringify(opts.httpMetadata || {}));
  },
  async get(key, opts = {}) {
    const p = safeKey(key);
    if (!existsSync(p)) return null;
    const buf = await readFile(p);
    const meta = JSON.parse(await readFile(p + '.meta', 'utf8').catch(() => '{}'));
    let slice = buf; let range;
    if (opts.range) {
      const r = opts.range;
      const off = r.suffix !== undefined ? Math.max(0, buf.length - r.suffix) : r.offset;
      if (off >= buf.length) throw new Error("range not satisfiable"); // like R2
      const len = r.length !== undefined ? Math.min(r.length, buf.length - off) : buf.length - off;
      slice = buf.subarray(off, off + len); range = r.suffix !== undefined ? { suffix: r.suffix } : { offset: off, length: len };
    }
    return { size: buf.length, httpMetadata: meta, range, body: new Blob([slice]).stream() };
  },
  async delete(keys) {
    for (const k of [].concat(keys)) { await rm(safeKey(k), { force: true }); await rm(safeKey(k) + '.meta', { force: true }); }
  },
};

// ---- Static assets (mirrors html_handling = auto-trailing-slash) ----
const pub = path.join(root, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
async function fileFor(p) {
  let clean;
  try { clean = path.normalize(decodeURIComponent(p)).replace(/^([/\\])+/, ''); } catch { return null; } // malformed address: no such file
  const candidates = clean === '' || clean === '.' ? ['index.html'] : [clean, clean + '.html', path.join(clean, 'index.html')];
  for (const c of candidates) {
    const full = path.join(pub, c);
    if (!full.startsWith(pub) || path.basename(full).startsWith('_')) continue;
    try { if ((await stat(full)).isFile()) return full; } catch {}
  }
  return null;
}
const ASSETS = {
  async fetch(req) {
    const u = new URL(req.url);
    const f = await fileFor(u.pathname);
    if (!f) return new Response('Not found', { status: 404 });
    return new Response(await readFile(f), { headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' } });
  },
};

// Headers Cloudflare applies to static files from public/_headers ("/*" block only).
const STATIC_HEADERS = readFileSync(path.join(pub, '_headers'), 'utf8').split(/\r?\n/)
  .filter((l) => /^\s+\S/.test(l)).map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; });

// ---- e-mail shim: messages are written to .dev-data/outbox instead of being sent ----
let mailNo = 0;
async function DEV_SEND_MAIL(from, to, raw) {
  const dir = path.join(dataDir, 'outbox');
  await mkdir(dir, { recursive: true });
  const f = path.join(dir, `${Date.now()}-${++mailNo}.eml`); // numbered: two messages can leave in the same millisecond
  await writeFile(f, raw);
  console.log('[mail] message for ' + to + ' written to ' + f);
}
// NO_R2=1 npm run dev: files go to the database, like a site without R2.
const env = { DB, ...(process.env.NO_R2 ? {} : { MEDIA }), ASSETS, MAILER: {}, DEV_SEND_MAIL, MAIL_FROM: 'noreply@localhost.test', R2_MAX_BYTES: '8000000000', R2_MAX_WRITES_MONTH: '800000', R2_MAX_READS_MONTH: '8000000', USER_QUOTA_BYTES: '60000000', ...vars };
const ctx = { waitUntil: (p) => Promise.resolve(p).catch(() => {}) };
const PORT = Number(process.env.PORT) || 8787;

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost:' + PORT}`);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
    const hasBody = !['GET', 'HEAD'].includes(req.method);
    const request = new Request(url, { method: req.method, headers, body: hasBody ? Readable.toWeb(req) : undefined, duplex: 'half' });

    // Assets first (like Cloudflare), except paths the Worker must handle.
    let response;
    const workerFirst = url.pathname.startsWith('/api/') || url.pathname.startsWith('/m/') || url.pathname === '/dashboard' || url.pathname === '/' || url.pathname.startsWith('/admin');
    if (!workerFirst && req.method === 'GET') {
      const a = await ASSETS.fetch(request);
      if (a.status !== 404) {
        response = a;
        for (const [k, v] of STATIC_HEADERS) response.headers.set(k, v);
      }
    }
    response ??= await worker.fetch(request, env, ctx);

    const out = {};
    response.headers.forEach((v, k) => { if (k !== 'set-cookie') out[k] = v; });
    const cookies = response.headers.getSetCookie();
    if (cookies.length) out['set-cookie'] = cookies;
    if (hasBody && !req.complete) out.connection = 'close'; // body refused before its end: this connection cannot be reused
    res.writeHead(response.status, out);
    if (response.body && req.method !== 'HEAD') res.end(Buffer.from(await response.arrayBuffer()));
    else res.end();
  } catch (e) {
    console.error(e);
    res.writeHead(500); res.end('Dev server error');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Card (local) : http://localhost:${PORT}`));
