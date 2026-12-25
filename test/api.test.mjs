// Whole server (src/worker.js), run locally with a temporary database and password. Run: npm test
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { once } from 'node:events';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = mkdtempSync(path.join(os.tmpdir(), 'card-test-'));
const PORT = 20000 + (process.pid % 20000);
const B = `http://localhost:${PORT}`;
const PASSWORD = 'a-test-password';
let server; let cookie = '';

const call = async (method, url, body, { auth = true, headers = {} } = {}) => {
  const raw = body instanceof Uint8Array || typeof body === 'string';
  const r = await fetch(B + url, { method, redirect: 'manual', headers: { origin: B, ...(auth && cookie ? { cookie } : {}), ...headers }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch {}
  return { status: r.status, headers: r.headers, text, json };
};
const edit = async (fn) => { const { profile } = (await call('GET', '/api/me')).json; fn(profile); const r = await call('PUT', '/api/profile', { profile }); assert.equal(r.status, 200); return r.json.profile; };
const visitor = (method, url, body, headers) => call(method, url, body, { auth: false, headers });

before(async () => {
  server = spawn(process.execPath, [path.join(root, 'dev/server.mjs')], { env: { ...process.env, PORT: String(PORT), DEV_DATA_DIR: dir, OWNER_PASSWORD: PASSWORD, HASH_SALT: 'salt' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await once(server.stdout, 'data');
  const r = await call('POST', '/api/auth/login', { password: PASSWORD });
  assert.equal(r.status, 200);
  cookie = r.headers.get('set-cookie').split(';')[0];
});
after(async () => { server.kill(); await once(server, 'exit'); rmSync(dir, { recursive: true, force: true }); });

test('protected pages and malformed requests', async () => {
  assert.equal((await visitor('GET', '/api/me')).status, 401);
  assert.equal((await visitor('GET', '/dashboard')).headers.get('location'), '/admin');
  assert.equal((await visitor('GET', '/api/me', undefined, { cookie: 'sid=%E0%A4%A' })).status, 401);
  assert.equal((await visitor('POST', '/api/auth/login', 'null')).status, 400);
  assert.equal((await visitor('POST', '/api/auth/login', { password: 'wrong' })).status, 401);
  assert.equal((await visitor('POST', '/api/auth/login', { password: PASSWORD }, { origin: 'https://other.test' })).status, 403);
  assert.equal((await visitor('GET', '/%E0%A4%A')).status, 404);
});

test('"$" in the name or bio does not break the page', async () => {
  const name = "A$'B$&C$$D$`"; const bio = '5$$ <b>'; await edit((p) => { p.name = name; p.bio = bio; });
  const html = (await visitor('GET', '/')).text;
  const data = JSON.parse(/<script id="card-data" type="application\/json">([\s\S]*?)<\/script>/.exec(html)[1]);
  assert.equal(data.profile.name, name); assert.equal(data.profile.bio, bio);
});

test('hidden content is never sent to visitors', async () => {
  await edit((p) => { p.layout.mode = 'long'; p.bio = 'HIDDEN-BIO'; p.card.items.find((i) => i.k === 'bio').on = false; p.sections = [{ id: 'hidden1', type: 'about', on: false, data: { text: 'HIDDEN-BLOCK' } }, { id: 'visible1', type: 'about', on: true, data: { text: 'VISIBLE-BLOCK' } }]; });
  for (const url of ['/', '/api/public/me']) { const { text } = await visitor('GET', url); assert.ok(text.includes('VISIBLE-BLOCK'), url); assert.ok(!/HIDDEN-BIO|HIDDEN-BLOCK/.test(text), url); }
  await edit((p) => { p.layout.mode = 'card'; });
  assert.ok(!(await visitor('GET', '/')).text.includes('VISIBLE-BLOCK'));
});

test('poll: removing an answer does not move the votes', async () => {
  await edit((p) => { p.layout.mode = 'long'; p.sections = [{ id: 'poll1', type: 'poll', on: true, data: { question: 'Q', options: ['A', 'B', 'C'] } }]; });
  const vote = (option, ua) => visitor('POST', '/api/poll/me/poll1', { option }, { 'user-agent': ua });
  assert.deepEqual((await vote(2, 'u1')).json.polls.poll1, { counts: [0, 0, 1], voted: 2 });
  assert.equal((await vote(0, 'u1')).json.polls.poll1.voted, 2); // one vote only
  await vote(0, 'u2');
  for (const bad of [null, -1, 3, 1.5, 'a']) assert.equal((await vote(bad, 'u3')).status, 400);
  await edit((p) => { const d = p.sections[0].data; d.options.shift(); d.ids.shift(); });
  const state = async (ua) => (await visitor('GET', '/api/public/me', undefined, { 'user-agent': ua })).json.polls.poll1;
  assert.deepEqual(await state('u1'), { counts: [0, 1], voted: 1 });
  assert.deepEqual(await state('u2'), { counts: [0, 1], voted: null });
  assert.deepEqual((await vote(0, 'u2')).json.polls.poll1, { counts: [1, 1], voted: 0 }); // the chosen answer is gone: a new vote is possible
});

test('media: upload, partial read, deletion', async () => {
  const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
  assert.equal((await call('POST', '/api/media?kind=audio&name=x', png)).status, 415);
  const { media } = (await call('POST', '/api/media?kind=image&name=x.png', png)).json;
  const read = async (range) => { const r = await visitor('GET', '/m/' + media.key, undefined, range ? { range } : {}); return [r.status, r.headers.get('content-range')]; };
  assert.deepEqual(await read(), [200, null]);
  assert.deepEqual(await read('bytes=0-9'), [206, 'bytes 0-9/70']);
  assert.deepEqual(await read('bytes=-5'), [206, 'bytes 65-69/70']);
  assert.deepEqual(await read('bytes=60-999'), [206, 'bytes 60-69/70']);
  assert.deepEqual(await read('bytes=70-'), [416, 'bytes */70']);
  assert.deepEqual(await read('bytes=9-2'), [200, null]);
  await edit((p) => { p.avatar = media.key; });
  assert.equal((await call('DELETE', '/api/media/' + media.key)).status, 200);
  assert.equal((await visitor('GET', '/m/' + media.key)).status, 404);
  assert.equal((await call('GET', '/api/me')).json.profile.avatar, '');
});
