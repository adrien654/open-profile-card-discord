// Draws every frame of public/frames with a local Edge or Chrome (GPU needed).
//   node tools/frames/build.mjs            everything (about two minutes)
//   node tools/frames/build.mjs crown card:gears
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../../public/frames');
const exe = [process.env.BROWSER_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => f && fs.existsSync(f));
if (!exe) throw new Error('Edge or Chrome not found: set BROWSER_PATH');

const server = http.createServer((q, r) => {
  const f = path.join(here, path.basename(q.url));
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(fs.readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'frames-'));
const browser = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', `--use-angle=${process.env.ANGLE || (process.platform === 'darwin' ? 'metal' : 'vulkan')}`, `http://127.0.0.1:${server.address().port}/render.html`], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let page;
for (let i = 0; i < 100 && !page; i++) {
  await sleep(150);
  try { const port = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page' && x.url.includes('render.html')); } catch { /* not ready yet */ }
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
await sleep(400);
let id = 0; const waiting = new Map();
ws.onmessage = (e) => { const d = JSON.parse(e.data); waiting.get(d.id)?.(d); waiting.delete(d.id); };
const run = async (code) => {
  const d = await new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: `(async()=>{while(location.protocol!=='http:'||document.readyState!=='complete')await new Promise((r)=>setTimeout(r,50));const m=await import(location.origin+'/record.js');${code}})()`, awaitPromise: true, returnByValue: true } })); });
  if (d.result.exceptionDetails) throw new Error(d.result.exceptionDetails.exception?.description || 'render error');
  return d.result.result.value;
};
try {
  const all = await run('return {p:Object.keys(m.PICTURES),c:Object.entries(m.CORNERS).map(([k,v])=>[k,v[0]])}');
  const only = process.argv.slice(2);
  const jobs = [...all.p.map((k) => ['picture', k, '', k]), ...all.c.flatMap(([k, n]) => (n === 2 ? ['tl', 'br'] : ['tl', 'tr', 'bl', 'br']).map((s) => ['card', k, s, `card:${k}`]))].filter((j) => !only.length || only.includes(j[3]));
  fs.mkdirSync(path.join(out, 'card'), { recursive: true });
  const table = path.resolve(here, '../../public/js/frame-hues.js');
  const hues = fs.existsSync(table) ? (await import(`file://${table}`)).default : { picture: {}, card: {} };
  let sum = 0;
  for (const [kind, key, spot] of jobs) {
    const limit = kind === 'card' ? 260 : 460; let r; let q = 0.8;
    for (; ; q -= 0.14) {
      r = await run(`return m.record('${kind}','${key}','${spot}',${JSON.stringify({ size: kind === 'card' ? 256 : 288, frames: q < 0.5 ? 28 : 40, ms: q < 0.5 ? 100 : 70, quality: q })})`);
      if (r.loop.length * 0.75 < limit * 1024 || q < 0.5) break;
    }
    const name = path.join(out, kind === 'card' ? `card/${key}-${spot}` : key);
    fs.writeFileSync(`${name}.webp`, Buffer.from(r.loop, 'base64'));
    fs.writeFileSync(`${name}-still.webp`, Buffer.from(r.still, 'base64'));
    if (spot !== 'tr' && spot !== 'bl' && spot !== 'br') hues[kind][key] = r.hue;
    const kb = Math.round((r.loop.length * 0.75) / 1024); sum += kb;
    console.log(`${kind} ${key} ${spot} ${kb} KB q${q.toFixed(2)}`);
  }
  fs.writeFileSync(table, `// Main hue of each frame, written by tools/frames/build.mjs: used to give a frame the colour chosen by the owner.\nexport default ${JSON.stringify(hues).replaceAll('"', '')};\n`);
  console.log(`${jobs.length} images, ${(sum / 1024).toFixed(1)} MB`);
} finally {
  ws.close(); browser.kill(); server.close(); server.closeAllConnections();
}
