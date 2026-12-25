// Removes what phones hide in photos and videos (GPS position, device, author…) before a file is published.
// Pixels and sound are never re-encoded. A file that cannot be read is returned unchanged.
const text = (b, o, n) => String.fromCharCode(...b.subarray(o, o + n));
const u16 = (b, o) => (b[o] << 8) | b[o + 1];
const u32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const u32le = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
function join(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

// EXIF orientation (1 to 8), read from the TIFF block at t. It is the only EXIF value kept.
function orientation(b, t, end) {
  const le = b[t] === 0x49;
  const r16 = (o) => (le ? b[o] | (b[o + 1] << 8) : u16(b, o));
  const dir = t + (le ? u32le(b, t + 4) : u32(b, t + 4));
  for (let i = 0, n = r16(dir); i < n && dir + 14 + i * 12 <= end; i++) {
    const e = dir + 2 + i * 12;
    if (r16(e) === 0x112) return r16(e + 8);
  }
  return 1;
}
const orientationTiff = (v) => [77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, v, 0, 0, 0, 0, 0, 0];
const orientationSegment = (v) => new Uint8Array([0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, ...orientationTiff(v)]);
function orientationChunk(v) { // same thing for a PNG, whose chunks end with a CRC-32
  const body = [101, 88, 73, 102, ...orientationTiff(v)]; // "eXIf"
  let crc = ~0;
  for (const x of body) { crc ^= x; for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1; }
  crc = ~crc;
  return new Uint8Array([0, 0, 0, 26, ...body, crc >>> 24, (crc >>> 16) & 255, (crc >>> 8) & 255, crc & 255]);
}

function jpeg(b) {
  const parts = [b.subarray(0, 2)];
  let turned = 1; let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) return b;
    while (b[i + 1] === 0xff) i++;
    const m = b[i + 1];
    if (m === 0xd9) { parts.push(b.subarray(i, i + 2)); break; } // what follows the picture (motion photo…) is dropped
    const end = i + 2 + u16(b, i + 2);
    if (m === undefined || end > b.length) return b;
    const exif = m === 0xe1 && text(b, i + 4, 4) === 'Exif';
    if (exif) turned = orientation(b, i + 10, end);
    // Kept: everything needed to decode, JFIF, colour profile (ICC) and Adobe colour transform.
    const app = m >= 0xe0 && m <= 0xef;
    if (m !== 0xfe && (!app || m === 0xe0 || m === 0xee || (m === 0xe2 && text(b, i + 4, 11) === 'ICC_PROFILE'))) parts.push(b.subarray(i, end));
    i = end;
    if (m !== 0xda) continue;
    let s = i; // compressed data: up to the next real marker
    for (;;) {
      s = b.indexOf(0xff, s);
      if (s < 0) { s = b.length; break; }
      const n = b[s + 1];
      if (n !== 0 && n !== 0xff && !(n >= 0xd0 && n <= 0xd7)) break;
      s += n === 0xff ? 1 : 2;
    }
    parts.push(b.subarray(i, s));
    i = s;
  }
  if (turned >= 2 && turned <= 8) parts.splice(1, 0, orientationSegment(turned));
  return join(parts);
}

function png(b) {
  const parts = [b.subarray(0, 8)];
  for (let i = 8; i + 12 <= b.length;) {
    const end = i + 12 + u32(b, i); const type = text(b, i + 4, 4);
    if (end > b.length) return b;
    const turned = type === 'eXIf' ? orientation(b, i + 8, end - 4) : 1;
    if (turned >= 2 && turned <= 8) parts.push(orientationChunk(turned));
    if (!['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'].includes(type)) parts.push(b.subarray(i, end));
    i = end;
    if (type === 'IEND') return join(parts);
  }
  return b;
}

function webp(b) {
  const parts = [b.slice(0, 12)];
  const stop = Math.min(b.length, 8 + u32le(b, 4));
  for (let i = 12; i + 8 <= stop;) {
    const size = u32le(b, i + 4); const end = i + 8 + size + (size & 1); const type = text(b, i, 4);
    if (i + 8 + size > b.length) return b;
    if (type !== 'EXIF' && type !== 'XMP ') {
      const c = b.slice(i, end);
      if (type === 'VP8X') c[8] &= ~0x0c; // "has EXIF" and "has XMP" flags
      parts.push(c);
    }
    i = end;
  }
  const out = join(parts);
  new DataView(out.buffer).setUint32(4, out.length - 8, true);
  return out;
}

// Descriptive boxes are blanked in place: nothing moves, so the video's internal positions stay right.
function mp4(b) {
  const out = b.slice();
  const walk = (from, to) => {
    for (let i = from; i + 8 <= to;) {
      let size = u32(out, i); let head = 8;
      if (size === 1) { size = u32(out, i + 8) * 2 ** 32 + u32(out, i + 12); head = 16; }
      if (size === 0) size = to - i;
      if (size < head || i + size > to) return;
      const type = text(out, i + 4, 4);
      if (type === 'moov' || type === 'trak') walk(i + head, i + size);
      else if (type === 'udta' || type === 'meta' || type === 'uuid') { out.set([102, 114, 101, 101], i + 4); out.fill(0, i + head, i + size); } // "free"
      i += size;
    }
  };
  walk(0, out.length);
  return out;
}

const CLEAN = { 'image/jpeg': jpeg, 'image/png': png, 'image/webp': webp, 'video/mp4': mp4 };
export function stripMetadata(bytes, mime) {
  try { return CLEAN[mime] ? CLEAN[mime](bytes) : bytes; } catch { return bytes; }
}
