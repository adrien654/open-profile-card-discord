// Renders the 3D picture frames (ray marching in WebGL2). Only used to produce public/frames/*.webp.
// Space: the picture is a disc of radius 1 at z = 0, facing the camera. Objects behind it are hidden,
// objects in front of it cast a soft shadow on it. T goes from 0 to 1 and every movement loops.
export const EXTENT = 1.8; // half width of the image, in picture radii
const HEAD = `#version 300 es
precision highp float; uniform float T; uniform vec2 R; out vec4 O;
#define PI 3.14159265
#define TAU 6.2831853
float wv(float k, float p) { return sin(TAU * (k * T + p)); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
float ell(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float cap(vec3 p, vec3 a, vec3 b, float r) { vec3 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)) - r; }
float cone(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return (length(pa - ba * h) - mix(ra, rb, h)) * .85; }
float tor(vec3 p, float r, float w) { return length(vec2(length(p.xy) - r, p.z)) - w; }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
vec2 pol(vec2 p, float n) { float a = atan(p.x, p.y), s = TAU / n; a = mod(a + s * .5, s) - s * .5; return length(p) * vec2(sin(a), cos(a)); }
float pid(vec2 p, float n) { return floor(mod(atan(p.x, p.y) / TAU * n + .5, n)); }
vec2 U(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
vec3 at(vec3 p, float deg, float r) { float a = radians(deg); p.xy -= vec2(sin(a), cos(a)) * r; p.xy = rot(-a) * p.xy; return p; }
struct Mat { vec3 a; float r; float m; vec3 e; float s; };
Mat M(vec3 a, float r, float m) { return Mat(a, r, m, vec3(0), 0.); }
Mat gold() { return M(vec3(1., .58, .13), .2, 1.); }
Mat silver() { return M(vec3(.82, .85, .92), .18, 1.); }
Mat gem(vec3 c) { Mat m = M(c, .05, .1); m.e = c * .3; return m; }
Mat soft(vec3 c, float s) { Mat m = M(c, .5, 0.); m.s = s; return m; }
Mat gloss(vec3 c) { Mat m = M(c, .16, 0.); m.s = .3; return m; }
Mat lamp(vec3 c) { Mat m = M(c * .3, .4, 0.); m.e = c; return m; }
vec3 up(vec3 p, float deg, float r) { float a = radians(deg); p.xy -= vec2(sin(a), cos(a)) * r; return p; }
float dot2(vec3 v) { return dot(v, v); }
vec2 bez(vec3 p, vec3 A, vec3 B, vec3 C) { // distance to a quadratic curve, and where on it
  vec3 a = B - A, b = A - 2. * B + C, c = a * 2., d = A - p; float kk = 1. / dot(b, b), kx = kk * dot(a, b), ky = kk * (2. * dot(a, a) + dot(d, b)) / 3., kz = kk * dot(d, a);
  float q = ky - kx * kx, q3 = q * q * q, e = kx * (2. * kx * kx - 3. * ky) + kz, h = e * e + 4. * q3;
  if (h >= 0.) { h = sqrt(h); vec2 x = (vec2(h, -h) - e) / 2.; vec2 u = sign(x) * pow(abs(x), vec2(1. / 3.)); float t = clamp(u.x + u.y - kx, 0., 1.); return vec2(length(d + (c + b * t) * t), t); }
  float z = sqrt(-q), v = acos(e / (q * z * 2.)) / 3., m = cos(v), n = sin(v) * 1.732050808; vec2 t = clamp(vec2(m + m, -n - m) * z - kx, 0., 1.);
  float d1 = dot2(d + (c + b * t.x) * t.x), d2 = dot2(d + (c + b * t.y) * t.y); return d1 < d2 ? vec2(sqrt(d1), t.x) : vec2(sqrt(d2), t.y); }
float ext(float d, float z, float h, float r) { vec2 w = vec2(d + r, abs(z) - h + r); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; } // flat shape → rounded volume
float seg2(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, c = b - a; return length(q - c * clamp(dot(q, c) / dot(c, c), 0., 1.)); }
float star2(vec2 p, float r, float n, float m) { float an = PI / n, en = PI / m; vec2 acs = vec2(cos(an), sin(an)), ecs = vec2(cos(en), sin(en)); float bn = mod(atan(p.x, p.y), 2. * an) - an; p = length(p) * vec2(cos(bn), abs(sin(bn))); p -= r * acs; p += ecs * clamp(-dot(p, ecs), 0., r * acs.y / ecs.y); return length(p) * sign(p.x); }
float heart2(vec2 p) { p.x = abs(p.x); p.y += .5; if (p.y + p.x > 1.) return sqrt(dot(p - vec2(.25, .75), p - vec2(.25, .75))) - .35355; vec2 a = p - vec2(0, 1), b = p - .5 * max(p.x + p.y, 0.); return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y); }
float box2(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
float heart(vec3 p, float s) { p /= s; return ext(heart2(p.xy), p.z, .2, .19) * s; }
float star(vec3 p, float s) { p /= s; return ext(star2(p.xy, 1., 5., 3.1), p.z, .22, .17) * s * .8; }
float leafs(vec3 p, float s) { p /= s; p.z += p.x * p.x * -.9 + .1 * p.y * p.y; float w = .34 * sqrt(max(1. - p.y * p.y, 0.)) * (1. - .28 * p.y); float d = max(abs(p.x) - w, abs(p.y) - 1.); return (ext(d, p.z, .05, .03) + .025 * smoothstep(.05, 0., abs(p.x))) * s * .6; }
float ring(vec3 p, float w) { return tor(p, 1.045, w); }
float horn(vec3 p, vec3 a, vec3 b, vec3 c, float w, float k) { vec2 q = bez(p, a, b, c); return (q.x - w * pow(1. - q.y, .8) - .004 - .05 * w * sin(q.y * k)) * .8; }
float AF; // how solid the surface is (glass, bubbles, ghosts)
vec3 GL; // light gathered around glowing things while marching
`;
const TAIL = `
vec3 nor(vec3 p) { vec2 e = vec2(.0012, -.0012); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
float sha(vec3 p, vec3 l) { float s = 1., t = .03; for (int i = 0; i < 26; i++) { float d = map(p + l * t).x; s = min(s, 9. * d / t); t += clamp(d, .02, .16); if (s < .005 || t > 2.6) break; } s = clamp(s, 0., 1.); return s * s * (3. - 2. * s); }
float occ(vec3 p, vec3 n) { float o = 0., k = 1.; for (int i = 1; i < 6; i++) { float h = .035 * float(i); o += (h - map(p + n * h).x) * k; k *= .72; } return clamp(1. - 2.6 * o, 0., 1.); }
vec3 env(vec3 d, float r) { // photo studio: soft sky, large light box top left, strip light on the right
  vec3 c = mix(vec3(.05, .045, .08), vec3(.34, .40, .55), smoothstep(-.6, .9, d.y));
  float k = mix(.05, .5, r);
  c += 3.4 * smoothstep(k, -k, length(max(abs(vec2(dot(d, normalize(vec3(.8, 0, .55))) + .05, d.y - .62)) - vec2(.34, .2), 0.)) - .06) * step(0., d.z + .55);
  c += vec3(1.1, 1.3, 1.9) * smoothstep(k, -k, abs(d.x - .82) - .07) * smoothstep(-.8, .3, d.y);
  c += vec3(.55, .32, .42) * smoothstep(.1, 1., -d.y);
  return c;
}
vec3 lit(vec3 p, vec3 rd, Mat m) {
  vec3 n = nor(p), v = -rd; float nv = max(dot(n, v), .001), ao = occ(p, n);
  vec3 f0 = mix(vec3(.045), m.a, m.m), dif = m.a * (1. - m.m), c = vec3(0); float a2 = max(m.r * m.r, .004); a2 *= a2;
  vec3 L[3]; L[0] = normalize(vec3(-.55, .85, .8)); L[1] = normalize(vec3(.85, .25, -.35)); L[2] = normalize(vec3(.4, -.7, .6));
  vec3 C[3]; C[0] = vec3(1., .95, .88) * 2.9; C[1] = vec3(.6, .74, 1.) * 1.5; C[2] = vec3(1., .72, .78) * .4;
  for (int i = 0; i < 3; i++) {
    vec3 l = L[i], h = normalize(l + v); float nl = dot(n, l), nh = max(dot(n, h), 0.), sh = i == 0 ? sha(p + n * .015, l) : 1.;
    float d = a2 / (PI * pow(nh * nh * (a2 - 1.) + 1., 2.)), g = .25 / mix(nv * max(nl, 0.) + .02, 1., m.r * .5 + .2);
    vec3 f = f0 + (1. - f0) * pow(1. - max(dot(h, v), 0.), 5.);
    float wrap = clamp((nl + m.s * .55) / (1. + m.s * .55), 0., 1.);
    c += (dif * wrap / PI * mix(1., sh, 1. - m.s * .45) + f * min(d * g, 14.) * max(nl, 0.) * sh) * C[i] * (i == 1 ? .4 + .6 * ao : 1.);
    c += dif * m.s * pow(clamp(dot(v, -normalize(l + n * .45)), 0., 1.), 2.5) * C[i] * .5;
  }
  vec3 rf = reflect(rd, n), fr = f0 + (max(vec3(1. - m.r), f0) - f0) * pow(1. - nv, 5.);
  c += env(rf, m.r) * fr * mix(.35, 1., ao) * (1. - m.r * .45) + dif * mix(vec3(.09, .08, .12), vec3(.26, .29, .38), n.y * .5 + .5) * ao;
  return c + m.e;
}
vec3 aces(vec3 x) { float l = dot(x, vec3(.3, .59, .11)); x = max(mix(vec3(l), x, 1.22), 0.); return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec2 uv = (gl_FragCoord.xy * 2. - R) / R.y * EXT;
  vec3 ro = vec3(0, .25, 8.), rd = normalize(vec3(uv, 0) - ro); GL = vec3(0);
  float disc = -ro.z / rd.z; bool in1 = INSIDE(uv); float end = in1 ? disc : 11., t = 5.4; vec2 h = vec2(0); bool hit = false;
  for (int i = 0; i < 150; i++) { h = map(ro + rd * t); if (h.x < .0009) { hit = true; break; } t += h.x * STEP; if (t > end) break; }
  if (t > end) hit = false;
  vec3 g = GL; vec4 c = vec4(0);
  vec4 bk = back(uv);
  if (hit) { vec3 p = ro + rd * t; int id = int(h.y + .5); AF = 1.; vec3 k = lit(p, rd, mat(id, p)); float fz = pow(1. - max(dot(nor(p), -rd), 0.), 2.2); c = vec4(aces(k * 1.05), clamp(max(AF + (1. - AF) * fz, smoothstep(.7, 1.6, max(k.r, max(k.g, k.b)))), 0., 1.)); }
  else if (in1) { vec3 q = vec3(uv, .012); float s = sha(q, normalize(vec3(-.35, .75, 1.1))), a = occ(q, vec3(0, 0, 1)); c = vec4(vec3(.002), clamp(.3 * (1. - s) + .3 * (1. - a), 0., .4)); }
  else c = bk;
  g = (1. - exp(-g)) * smoothstep(EXT, EXT * .8, max(abs(uv.x), abs(uv.y))); float ga = max(g.r, max(g.g, g.b)); if (hit) c.rgb = min(c.rgb + g * .8, 1.);
  else if (ga > .002) { float a = c.a + ga * (1. - c.a); c.rgb = (c.rgb * c.a * (1. - ga * .5) + g) / max(a, .001); c.a = a; }
  vec4 f = front(uv); c.rgb = mix(c.rgb * c.a, f.rgb, f.a) ; c.a = c.a + f.a * (1. - c.a); c.rgb /= max(c.a, .001);
  c.rgb = pow(clamp(c.rgb, 0., 1.), vec3(1. / 2.2)); O = vec4(c.rgb * c.a, c.a);
}`;
// Card corners: the corner of the card is the origin, the card goes toward +x and -y. MR mirrors the drawing for
// the other corners without touching the light. ed() is the distance to the outline, negative inside.
const CARD = `uniform vec2 MR;
vec3 C(vec3 p) { p.xy = p.xy * MR - vec2(-.55, .55); return p; }
float ed(vec2 p) { vec2 q = vec2(-p.x, p.y) + .43; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .43; }
float far(vec3 p) { return max(p.x, -p.y); }
float rail(vec3 p, float o, float z, float w) { float t = smoothstep(1.8, .95, far(p)); return length(vec2(ed(p.xy) - o, p.z - z)) - w * t + .012 * (1. - t); }
vec3 on(vec3 p, float s, float o) { // a point of the outline: s < 0 down the side, s > 0 along the top
  float a = .675; vec2 c = vec2(.43, -.43); float u = abs(s); vec2 q; float an; if (u < .3377) { an = -PI / 4. + s / .43; q = c + vec2(sin(an), cos(an)) * (.43 + o); } else if (s > 0.) { an = 0.; q = vec2(.43 + u - .3377, o); } else { an = -PI / 2.; q = vec2(-o, -.43 - u + .3377); } p.xy = rot(-an) * (p.xy - q); return p; }
`;
export function makeRenderer(size, scale = 3, card = false) {
  const big = new OffscreenCanvas(size * scale, size * scale);
  const gl = big.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  return (scene) => {
    const src = HEAD + (card ? CARD : '') + (/\bvec4 back\(/.test(scene) ? '' : 'vec4 back(vec2 u) { return vec4(0); }\n') + (/\bvec4 front\(/.test(scene) ? '' : 'vec4 front(vec2 u) { return vec4(0); }\n') + scene
      + `\n#define EXT ${card ? '1.30' : EXTENT.toFixed(2)}\n#define INSIDE(u) ${card ? 'ed(C(vec3(u, 0.)).xy) < 0.' : 'length(u) < 1.'}\n#define STEP ${/STEPS (\.\d+)/.exec(scene)?.[1] || '.8'}\n` + TAIL;
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main() { gl_Position = vec4(a, 0, 1); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, src)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, big.width, big.height);
    return (t, target, mr = [1, 1]) => {
      if (card) gl.uniform2f(gl.getUniformLocation(pr, 'MR'), mr[0], mr[1]);
      gl.uniform1f(gl.getUniformLocation(pr, 'T'), t); gl.uniform2f(gl.getUniformLocation(pr, 'R'), big.width, big.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const g = target.getContext('2d'); g.clearRect(0, 0, target.width, target.height); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, target.width, target.height);
    };
  };
}
