// Liquid glass for the profile card.
// Every browser gets the CSS part (light blur, saturation, specular rim: see .fx-liquid in profile.css).
// Chromium browsers can also run an SVG filter on the backdrop: this adds the refraction that bends
// the background near the edges, like a real piece of glass. The displacement map is drawn here for
// the card's exact size and corner radius, and redrawn when the card is resized.
const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

// backdrop-filter: url(#…) only works in Chromium (Chrome, Edge, Opera, Brave, Android).
const canRefract = () => !!navigator.userAgentData?.brands?.some((b) => /Chromium/.test(b.brand));

// R/G encode where each pixel samples the backdrop from: neutral (128) in the middle,
// pushed toward the centre near the edges with a rounded-bevel profile.
function mapUrl(w, h, radius, bevel) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const hx = w / 2; const hy = h / 2;
  const r = Math.min(radius, hx, hy);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hx; const py = y + 0.5 - hy;
      const ax = Math.abs(px); const ay = Math.abs(py);
      const qx = ax - (hx - r); const qy = ay - (hy - r);
      let dist; let nx; let ny;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; dist = r - l; nx = qx / l; ny = qy / l; }
      else if (hx - ax < hy - ay) { dist = hx - ax; nx = 1; ny = 0; }
      else { dist = hy - ay; nx = 0; ny = 1; }
      const t = Math.min(1, Math.max(0, 1 - dist / bevel));
      const m = 1 - Math.sqrt(1 - t * t);
      const i = (y * w + x) * 4;
      d[i] = 128 - Math.sign(px || 1) * nx * m * 127;
      d[i + 1] = 128 - Math.sign(py || 1) * ny * m * 127;
      d[i + 2] = 128;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

export function liquidGlass(card, { blur = 4 } = {}) {
  if (!card || !canRefract() || !('ResizeObserver' in window)) return () => {};
  const id = `pf-lg-${++uid}`;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  // Blur, saturation and brightness live inside the filter: in Chromium, mixing url() with CSS
  // functions such as blur() in one backdrop-filter also blurs the card's own content.
  svg.innerHTML = `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" edgeMode="duplicate" result="soft"/>
    <feImage result="map" x="0" y="0" preserveAspectRatio="none"/>
    <feDisplacementMap in="soft" in2="map" xChannelSelector="R" yChannelSelector="G" result="bent"/>
    <feColorMatrix in="bent" type="saturate" values="1.5" result="sat"/>
    <feComponentTransfer in="sat"><feFuncR type="linear" slope=".93" intercept=".015"/><feFuncG type="linear" slope=".93" intercept=".015"/><feFuncB type="linear" slope=".93" intercept=".015"/></feComponentTransfer></filter>`;
  card.parentElement.append(svg);
  const img = svg.querySelector('feImage');
  const disp = svg.querySelector('feDisplacementMap');

  let last = '';
  let timer = 0;
  const draw = () => {
    const w = Math.round(card.offsetWidth); const h = Math.round(card.offsetHeight);
    if (w < 20 || h < 20) return;
    const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
    const key = `${w}x${h}x${radius}`;
    if (key === last) return;
    last = key;
    const bevel = Math.max(12, Math.min(26, Math.min(w, h) * 0.08));
    img.setAttribute('width', w); img.setAttribute('height', h);
    img.setAttribute('href', mapUrl(w, h, radius, bevel));
    disp.setAttribute('scale', String(Math.round(bevel * 1.7)));
    card.style.backdropFilter = `url(#${id})`;
  };
  const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(draw, last ? 120 : 0); });
  ro.observe(card);
  return () => { ro.disconnect(); clearTimeout(timer); svg.remove(); card.style.backdropFilter = ''; };
}
