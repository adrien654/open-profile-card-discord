// Animated browser-tab title for the public card. `set` receives each frame (document.title, or a preview
// element in the dashboard). Background tabs only run timers about once per second: the animation still
// moves there, just more slowly.
const SPEED = { slow: 1.6, normal: 1, fast: 0.6 };
const chars = (s) => Array.from(s);

export function animateTitle(text, anim, speed, set) {
  const t = String(text || '').trim();
  const k = SPEED[speed] || 1;
  set(t);
  if (!t || anim === 'none' || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const c = chars(t);
  let timer = 0;
  let i = 0;
  const loop = (fn, ms) => { const step = () => { const wait = fn(); timer = setTimeout(step, (wait ?? ms) * k); }; step(); };

  if (anim === 'typing') {
    let n = 1; let dir = 1;
    loop(() => {
      set(c.slice(0, n).join('') + (n < c.length ? '_' : ''));
      if (dir === 1 && n >= c.length) { dir = -1; return 2200; }
      if (dir === -1 && n <= 1) { dir = 1; return 700; }
      n += dir;
      return dir === 1 ? 190 : 90;
    });
  } else if (anim === 'scroll') {
    const ring = [...c, ' ', ' ', '•', ' ', ' '];
    loop(() => { set(ring.slice(i).concat(ring.slice(0, i)).join('')); i = (i + 1) % ring.length; }, 260);
  } else if (anim === 'blink') {
    loop(() => { set(i++ % 2 ? '⠀' : t); return i % 2 ? 1100 : 500; });
  } else if (anim === 'bounce') {
    loop(() => {
      const p = i % c.length; i++;
      set(c.map((ch, j) => (j === p ? ch.toUpperCase() : ch.toLowerCase())).join(''));
    }, 220);
  } else if (anim === 'spinner') {
    const f = ['◐', '◓', '◑', '◒'];
    loop(() => { set(`${f[i++ % f.length]} ${t}`); }, 220);
  } else if (anim === 'sparkle') {
    const f = [`✦ ${t}`, `✧ ${t} ✦`, `${t} ✧`, `✦ ${t} ✧`];
    loop(() => { set(f[i++ % f.length]); }, 420);
  }
  return () => { clearTimeout(timer); set(t); };
}
