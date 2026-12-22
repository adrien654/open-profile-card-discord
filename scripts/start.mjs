// Starts the card on this computer: asks for a password the first time, then opens the browser.
import { existsSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vars = path.join(root, '.dev.vars');
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.log(`Node.js 22.13 or later is needed (this is ${process.versions.node}). Get it at https://nodejs.org`);
  process.exit(1);
}
if (!existsSync(vars)) {
  console.log('\nWelcome! Choose the password of your dashboard (10 characters or more, no quotes).');
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  let pw = '';
  process.stdout.write('Password: ');
  for await (const line of rl) {
    pw = line.trim();
    if (pw.length >= 10 && !pw.includes('"')) break;
    pw = '';
    process.stdout.write('Too short, or contains a quote. Password: ');
  }
  rl.close();
  if (!pw) process.exit(1);
  writeFileSync(vars, `OWNER_PASSWORD="${pw}"\n`);
}
const port = process.env.PORT || '8787';
const url = `http://localhost:${port}/admin`;
console.log(`\nYour card: ${url}\nKeep this window open. Close it to stop.\n`);
await import('../dev/server.mjs');
if (!process.env.NO_OPEN) {
  const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}
