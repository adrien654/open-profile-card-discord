// Puts the site online on Cloudflare: npm run setup
// It only runs Wrangler on YOUR account, after you sign in, and asks before acting. Safe to run again.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOML = path.join(root, 'wrangler.toml');
const DB_NAME = 'card-discord';
const BUCKET = 'card-discord-media';
const WRANGLER = ['--yes', 'wrangler@4'];

const c = { b: (s) => `\x1b[1m${s}\x1b[0m`, g: (s) => `\x1b[32m${s}\x1b[0m`, y: (s) => `\x1b[33m${s}\x1b[0m`, r: (s) => `\x1b[31m${s}\x1b[0m`, d: (s) => `\x1b[2m${s}\x1b[0m` };
const step = (n, t) => console.log(`\n${c.b(`${n}. ${t}`)}`);
const ok = (t) => console.log(c.g(`   ✓ ${t}`));
const warn = (t) => console.log(c.y(`   ! ${t}`));
const fail = (t) => { console.log(c.r(`\n✗ ${t}`)); process.exit(1); };

// Interactive in a terminal; with piped input (`… | npm run setup`), answers are read one per line.
const TTY = !!process.stdin.isTTY;
let queue = [];
if (!TTY) {
  const chunks = [];
  for await (const ch of process.stdin) chunks.push(ch);
  queue = Buffer.concat(chunks).toString('utf8').split(/\r?\n/);
}
async function ask(q, def = '') {
  let a;
  if (TTY) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    a = (await rl.question(`   ${q}${def ? c.d(` [${def}]`) : ''} `)).trim();
    rl.close();
  } else {
    a = (queue.shift() ?? '').trim();
    console.log(`   ${q} ${c.d(a || def || '(empty)')}`);
  }
  return a || def;
}
const yes = async (q, def = 'y') => /^(y|yes)$/i.test(await ask(`${q} (y/n)`, def));

// Runs Wrangler. mode "capture" returns the output, "inherit" lets the user interact.
function wrangler(args, { mode = 'capture', input } = {}) {
  // One fixed command line: every argument comes from this script, never from user input.
  const r = spawnSync(['npx', ...WRANGLER, ...args].join(' '), {
    cwd: root, shell: true, encoding: 'utf8', input,
    stdio: mode === 'inherit' ? 'inherit' : [input === undefined ? 'inherit' : 'pipe', 'pipe', 'pipe'],
  });
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
}
const readToml = () => readFileSync(TOML, 'utf8');
const writeToml = (t) => writeFileSync(TOML, t);

console.log(c.b('\nPutting your card online on Cloudflare (free plan)'));
console.log(c.d('Steps already done are skipped. Ctrl+C stops at any time.'));

// 1. account
step(1, 'Sign in to your Cloudflare account');
let who = wrangler(['whoami']);
if (/not authenticated|not logged in/i.test(who.out) || who.code !== 0) {
  if (!TTY) fail('Not signed in: run this in a terminal.');
  console.log('   A Cloudflare sign-in page will open in your browser.');
  if (wrangler(['login'], { mode: 'inherit' }).code !== 0) fail('Sign-in cancelled or failed.');
  who = wrangler(['whoami']);
}
const email = /associated with the email (\S+?)\.?\s/i.exec(who.out)?.[1];
ok(email ? `Signed in: ${email}` : 'Signed in.');

// 2. database
step(2, 'D1 database');
let toml = readToml();
let dbId = /database_id\s*=\s*"([0-9a-f-]{36})"/i.exec(toml)?.[1];
if (/^0{8}-/.test(dbId || '')) dbId = ''; // placeholder of a fresh copy
if (!dbId) {
  const list = wrangler(['d1', 'list', '--json']);
  try { dbId = JSON.parse(list.out.slice(list.out.indexOf('['))).find((d) => d.name === DB_NAME)?.uuid; } catch {}
  if (dbId) ok(`Database “${DB_NAME}” already on the account.`);
  else {
    const made = wrangler(['d1', 'create', DB_NAME]);
    dbId = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(made.out)?.[1];
    if (!dbId) fail(`Could not create the database:\n${made.out}`);
    ok(`Database “${DB_NAME}” created.`);
  }
  toml = toml.replace(/database_id\s*=\s*"[^"]*"/, `database_id = "${dbId}"`);
  writeToml(toml);
  ok('ID saved in wrangler.toml.');
} else ok('Already set in wrangler.toml.');
console.log('   Creating or updating the tables:');
if (wrangler(['d1', 'migrations', 'apply', 'DB', '--remote'], { mode: 'inherit' }).code !== 0) fail('The tables could not be created.');
ok('Tables up to date.');

// 3. bigger files (optional)
step(3, 'Bigger files (optional)');
toml = readToml();
if (/^\[\[r2_buckets\]\]/m.test(toml)) ok('R2 already turned on in wrangler.toml.');
else {
  console.log(c.d('   Pictures and music work without this: they are kept in the database (video: 20 MB at most).'));
  console.log(c.d('   R2 accepts bigger files. Free up to 10 GB, but Cloudflare asks for a payment method.'));
  if (await yes('Use R2?', 'n')) {
    const there = wrangler(['r2', 'bucket', 'list']).out.includes(BUCKET);
    if (there || wrangler(['r2', 'bucket', 'create', BUCKET]).code === 0) {
      writeToml(toml.replace(/^# (\[\[r2_buckets\]\])\r?\n# (binding = "MEDIA")\r?\n# (bucket_name = "[^"]*")/m, '$1\n$2\n$3'));
      ok('R2 turned on.');
    } else warn('R2 is not turned on for this account (Cloudflare dashboard > R2). Continuing without it.');
  }
}

// 4. domain
step(4, 'Domain');
toml = readToml();
const curDomain = /^routes\s*=\s*\[\{\s*pattern\s*=\s*"([^"]+)"/m.exec(toml)?.[1] || '';
console.log(c.d('   Leave empty for the free …workers.dev address. A domain must already be on your Cloudflare account.'));
const domain = (await ask('Your domain (e.g. example.com):', curDomain)).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
if (domain && domain !== curDomain) {
  if (!/^(?=.{3,253}$)([a-z0-9-]+\.)+[a-z]{2,}$/.test(domain)) fail('Invalid domain name.');
  console.log(c.d(`   Cloudflare will create the DNS record of ${domain} itself.`));
  if (await yes(`Connect ${domain} to the site?`)) {
    const line = `routes = [{ pattern = "${domain}", custom_domain = true }]`;
    toml = readToml();
    // `routes` must sit before the first [section], otherwise TOML puts it inside that section.
    toml = /^#?\s*routes\s*=.*$/m.test(toml) ? toml.replace(/^#?\s*routes\s*=.*$/m, line) : toml.replace(/^(workers_dev\s*=.*)$/m, `$1\n${line}`);
    writeToml(toml);
    ok(`Domain ${domain} added to wrangler.toml.`);
  }
} else if (domain) ok(`Domain ${domain} already set.`);

// 5. deploy
step(5, 'Going online');
const dep = wrangler(['deploy']);
console.log(c.d(dep.out.split(/\r?\n/).filter((l) => /https?:\/\/|Uploaded|Deployed|error/i.test(l)).map((l) => `   ${l.trim()}`).join('\n')));
if (dep.code !== 0) fail(`Deployment failed:\n${dep.out}`);
const url = domain ? `https://${domain}` : /(https:\/\/[^\s]+\.workers\.dev)/.exec(dep.out)?.[1] || '';
ok('The site is online.');

// 6. secrets
step(6, 'Secrets (never written in the project)');
let existing = [];
const sl = wrangler(['secret', 'list']);
try { existing = JSON.parse(sl.out.slice(sl.out.indexOf('['))).map((s) => s.name); } catch {}
const putPrompt = (name, min = 1) => {
  if (TTY) return wrangler(['secret', 'put', name], { mode: 'inherit' }).code === 0;
  const v = (queue.shift() ?? '').trim();
  if (v.length < min) { warn(`Value too short for ${name} (${min} characters minimum).`); return false; }
  return putValue(name, v);
};
function putValue(name, value) { if (!value) return false; return wrangler(['secret', 'put', name], { input: `${value}\n` }).code === 0; }

if (!existing.includes('OWNER_PASSWORD') || await yes('Change the dashboard password?', 'n')) {
  console.log('   Type the dashboard password (10 characters minimum):');
  if (!putPrompt('OWNER_PASSWORD', 10)) fail('Password not saved.');
  ok('Password saved. Devices already signed in are signed out.');
} else ok('Password already set.');

console.log(`\n${c.g(c.b('Done.'))}`);
if (url) {
  console.log(`   Dashboard: ${c.b(`${url}/admin`)}`);
  console.log(`   Card:      ${c.b(url)}`);
}
if (domain) console.log(c.d('   The domain certificate can take a few minutes to be ready.'));
