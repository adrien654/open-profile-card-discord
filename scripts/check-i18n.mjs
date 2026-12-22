// npm run i18n: every language must have the same texts and the same {0} placeholders as French (the reference).
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../public/i18n/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
const holes = (s) => (s.match(/\{\d\}/g) || []).sort().join();
let bad = 0;
for (const prefix of ['', 'card-']) {
  const ref = Object.keys(read(`${prefix}fr.json`));
  for (const f of readdirSync(dir).filter((x) => (prefix ? x.startsWith(prefix) : !x.startsWith('card-')))) {
    const d = read(f);
    const missing = ref.filter((k) => !d[k]);
    const extra = Object.keys(d).filter((k) => !ref.includes(k));
    const wrong = ref.filter((k) => d[k] && holes(k) !== holes(d[k]));
    if (missing.length || extra.length || wrong.length) { bad++; console.log(f, { missing, extra, wrong }); }
  }
  console.log(`${prefix || 'dashboard'}: ${ref.length} texts`);
}
process.exit(bad ? 1 : 0);
