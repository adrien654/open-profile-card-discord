import { initI18n } from './i18n.js';

// The page stays hidden while it is translated, which cancels the field's autofocus.
initI18n().then(() => { if (document.activeElement === document.body) pw.focus(); });
const form = document.getElementById('gate');
const pw = document.getElementById('pw');
const msg = document.getElementById('msg');
const field = document.getElementById('field');
const go = document.getElementById('go');
const wrap = document.getElementById('pw-wrap');
const mask = document.getElementById('pw-mask');
const eye = document.getElementById('pw-eye');

// Masked: the input text is transparent and a centred row of * is drawn over it. The input stays type=password.
const drawMask = () => { mask.textContent = '*'.repeat(pw.value.length); };
eye.addEventListener('click', () => {
  const show = eye.getAttribute('aria-pressed') !== 'true';
  pw.type = show ? 'text' : 'password';
  wrap.classList.toggle('masked', !show);
  eye.setAttribute('aria-pressed', String(show));
  const label = show ? 'Hide password' : 'Show password';
  eye.setAttribute('aria-label', label);
  eye.title = label;
  pw.focus();
});
pw.addEventListener('change', drawMask);

// The password is checked on its own once typing pauses (or after autofill), without having to press Entrer.
// Silent while typing: an error is only shown after an explicit submit. Same rate limit as a normal login.
const MIN = 10;
let timer = 0;
let busy = false;
let again = false;
let tried = '';

const setMsg = (text, cls = '') => { msg.className = 'msg' + (cls ? ' ' + cls : ''); msg.textContent = text; pw.setAttribute('aria-invalid', String(cls === 'err')); };

async function check(explicit) {
  const value = pw.value;
  if (busy) { if (explicit) again = true; return; } // Entrer during a silent check: run it right after
  if (!value) return;
  if (!explicit && (value.length < MIN || value === tried)) return;
  busy = true;
  tried = value;
  if (explicit) go.disabled = true;
  field.classList.remove('is-error');
  if (explicit) setMsg('');
  try {
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: value }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { again = false; setMsg('Access granted.', 'ok'); location.replace('/dashboard'); return; }
    if (!explicit && r.status === 401) return;
    setMsg(j.error || 'Could not sign in.', 'err');
    field.classList.add('is-error');
    field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake');
    if (explicit) pw.select();
  } catch {
    setMsg('Server unreachable. Check your connection.', 'err');
  } finally {
    busy = false;
    go.disabled = false;
    if (again) { again = false; check(true); }
  }
}

pw.addEventListener('input', () => {
  drawMask();
  clearTimeout(timer);
  field.classList.remove('is-error');
  if (msg.classList.contains('err')) setMsg('');
  timer = setTimeout(() => check(false), 700);
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  clearTimeout(timer);
  if (!pw.value) { pw.focus(); return; }
  check(true);
});

// ---- forgotten password: code by e-mail, then a new password ----
const reset = document.getElementById('reset');
const rsMsg = document.getElementById('rs-msg');
const rsSet = (text, cls = '') => { rsMsg.className = 'msg' + (cls ? ' ' + cls : ''); rsMsg.textContent = text; };
const step = (name) => reset.querySelectorAll('[data-step]').forEach((el) => { el.hidden = el.dataset.step !== name; });
document.getElementById('forgot').addEventListener('click', () => {
  clearTimeout(timer);
  form.hidden = true; reset.hidden = false; step('ask'); rsSet('');
  reset.querySelector('[data-step="ask"] .btn-submit').focus();
});
reset.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { reset.hidden = true; form.hidden = false; pw.focus(); }));
reset.addEventListener('submit', async (e) => {
  e.preventDefault();
  const asking = !reset.querySelector('[data-step="ask"]').hidden;
  const btn = reset.querySelector(`[data-step="${asking ? 'ask' : 'code'}"] .btn-submit`);
  const post = async (url, body) => {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Something went wrong.');
    return j;
  };
  btn.disabled = true; rsSet('');
  try {
    if (asking) {
      await post('/api/auth/reset', {});
      step('code'); document.getElementById('rs-code').focus();
    } else {
      const next = document.getElementById('rs-new').value;
      if (next.length < 12) throw new Error('The new password must have at least 12 characters.');
      if (next !== document.getElementById('rs-again').value) throw new Error('The two passwords do not match.');
      await post('/api/auth/reset/confirm', { code: document.getElementById('rs-code').value, next });
      rsSet('Password changed.', 'ok');
      location.replace('/dashboard');
    }
  } catch (x) { rsSet(x.message, 'err'); } finally { btn.disabled = false; }
});
