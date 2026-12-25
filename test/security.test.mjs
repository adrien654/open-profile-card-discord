// Attacks that once worked against the server: they must fail. Run: npm test
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { once } from 'node:events';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripMetadata } from '../src/strip.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = mkdtempSync(path.join(os.tmpdir(), 'card-security-'));
const PORT = 40000 + (process.pid % 9000);
const B = `http://localhost:${PORT}`;
const PASSWORD = 'a-test-password';
let server; let cookie = '';

const call = async (method, url, body, headers = {}) => {
  const r = await fetch(B + url, { method, redirect: 'manual', headers: { origin: B, ...headers }, body: body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body) });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch {}
  return { status: r.status, headers: r.headers, text, json };
};
const from = (ip, more = {}) => ({ 'cf-connecting-ip': ip, ...more });
const login = (password, headers) => call('POST', '/api/auth/login', { password }, headers);
const cookies = (r) => r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const lastCode = () => { const box = path.join(dir, 'outbox'); const raw = readFileSync(path.join(box, readdirSync(box).sort((a, b) => parseInt(a.split('-')[1], 10) - parseInt(b.split('-')[1], 10)).at(-1)), 'utf8'); return /: (\d+)\r?\n/.exec(Buffer.from(raw.split('\r\n\r\n')[1], 'base64').toString())[1]; };

before(async () => {
  server = spawn(process.execPath, [path.join(root, 'dev/server.mjs')], { env: { ...process.env, PORT: String(PORT), DEV_DATA_DIR: dir, OWNER_PASSWORD: PASSWORD, HASH_SALT: 'salt', CONFIRM_EMAILS: 'test@example.test' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await once(server.stdout, 'data');
  cookie = cookies(await login(PASSWORD, from('192.0.2.1')));
  const { profile } = (await call('GET', '/api/me', undefined, { cookie })).json;
  await call('PUT', '/api/profile', { profile }, { cookie }); // until the first save, visitors are sent to the sign-in page
});
after(async () => { server.kill(); await once(server, 'exit'); rmSync(dir, { recursive: true, force: true }); });

test('views: a visitor cannot inflate the counter by changing browser', async () => {
  const total = async () => (await call('GET', '/api/me', undefined, { cookie })).json.views.total;
  const start = await total();
  await Promise.all(Array.from({ length: 30 }, (_, i) => call('GET', '/', undefined, from('192.0.2.50', { 'user-agent': 'Mozilla/5.0 n' + i }))));
  assert.equal(await total() - start, 10);
});

test('picture: the GPS position is removed, the rotation is kept', async () => {
  const seg = (m, d) => Buffer.concat([Buffer.from([0xff, m, (d.length + 2) >> 8, (d.length + 2) & 255]), d]);
  const tiff = Buffer.concat([Buffer.from([77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0]), Buffer.from('GPS-SECRET')]);
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xe1, Buffer.concat([Buffer.from('Exif\0\0'), tiff])), seg(0xdb, Buffer.alloc(65, 1)), seg(0xda, Buffer.from([1, 1, 0, 0, 63, 0])), Buffer.from([5, 0xff, 0, 7, 0xff, 0xd0, 9, 0xff, 0xd9]), Buffer.from('GPS-SECRET')]);
  const { media } = (await call('POST', '/api/media?kind=image&name=p.jpg', new Uint8Array(jpg), { cookie })).json;
  const out = Buffer.from(await (await fetch(`${B}/m/${media.key}`)).arrayBuffer());
  assert.ok(!out.includes('GPS-SECRET'));
  assert.equal(out.length, media.size);
  assert.equal(out[out.indexOf('Exif') + 6 + 19], 6);
  assert.ok(out.includes(Buffer.from([5, 0xff, 0, 7, 0xff, 0xd0, 9, 0xff, 0xd9])));
  const box = (t, d) => { const h = Buffer.alloc(8, t.padStart(8), 'latin1'); h.writeUInt32BE(d.length + 8); return Buffer.concat([h, d]); };
  const mp4 = Buffer.concat([box('ftyp', Buffer.from('isom')), box('moov', box('udta', Buffer.from('GPS-SECRET'))), box('mdat', Buffer.from('IMAGE'))]);
  const clean = Buffer.from(stripMetadata(new Uint8Array(mp4), 'video/mp4'));
  assert.ok(clean.length === mp4.length && !clean.includes('GPS-SECRET') && clean.includes('IMAGE'));
  const broken = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0xff]);
  assert.equal(stripMetadata(broken, 'image/jpeg'), broken);
});

test('oversized or booby-trapped requests', async () => {
  assert.equal((await login('x'.repeat(3e5), from('192.0.2.60'))).status, 413);
  assert.equal((await call('POST', '/api/media?kind=constructor', new Uint8Array(9), { cookie })).status, 400);
});

test('sign-in: 20 tries per address, even at the same time or spread over one IPv6 line', async () => {
  const count = async (ip) => (await Promise.all(Array.from({ length: 40 }, (_, i) => login('wrong-password', from(ip(i)))))).filter((r) => r.status === 401).length;
  assert.equal(await count(() => '192.0.2.70'), 20);
  assert.equal(await count((i) => `2001:db8:1:2::${(i + 1).toString(16)}`), 20);
});

test('a stranger cannot lock the owner out', async () => {
  await Promise.all(Array.from({ length: 60 }, (_, i) => login('wrong-password', from('198.51.100.' + i))));
  assert.equal((await login(PASSWORD, from('203.0.113.1'))).status, 429); // unknown device: general limit
  assert.equal((await login(PASSWORD, from('203.0.113.1', { cookie }))).status, 200); // device used before
  const forged = cookie.replace(/dev=[^;]*/, 'dev=' + 'a'.repeat(32) + '.' + 'b'.repeat(64));
  assert.equal((await login(PASSWORD, from('203.0.113.1', { cookie: forged }))).status, 429);
});

test('no IP address is stored', () => {
  const db = new DatabaseSync(path.join(dir, 'dev.sqlite'), { readOnly: true });
  const keys = db.prepare('SELECT k FROM rate_limits').all().map((r) => r.k); db.close();
  assert.ok(keys.length > 5 && keys.every((k) => /^[a-f0-9]{64}$/.test(k)));
});

test('forgotten password: 5 tries in all, even at the same time', async () => {
  const next = 'a-brand-new-password';
  const confirm = (code, i) => call('POST', '/api/auth/reset/confirm', { code, next }, from('203.0.113.' + i));
  const ask = async (i) => { assert.equal((await call('POST', '/api/auth/reset', {}, from('203.0.113.' + i))).status, 200); return lastCode(); };
  const first = await ask(10);
  assert.match(first, /^\d{8}$/);
  const wrong = first === '00000000' ? '00000001' : '00000000';
  const tries = await Promise.all(Array.from({ length: 40 }, (_, i) => confirm(wrong, 20 + i)));
  assert.equal(tries.filter((r) => /^Wrong code/.test(r.json.error)).length, 5);
  assert.equal((await confirm(first, 80)).status, 400); // the right code is refused too
  const r = await confirm(await ask(11), 81);
  assert.equal(r.status, 200);
  assert.equal((await call('GET', '/api/me', undefined, { cookie })).status, 401); // older devices are signed out
  assert.equal((await call('GET', '/api/me', undefined, { cookie: cookies(r) })).status, 200);
  assert.equal((await login(PASSWORD, from('203.0.113.90', { cookie }))).status, 401);
  assert.equal((await login(next, from('203.0.113.90', { cookie }))).status, 200);
});
