// One scene per picture frame: map(p) → (distance, material number), mat(number, p) → material.
// Helpers (at, up, bez, ring, heart, star, leafs…) are in engine.js.
export const SAKURA = `
float petals(vec3 p, float o) { p.xy = rot(o) * p.xy; vec2 q = pol(p.xy, 5.); float r = length(p.xy); vec3 k = vec3(q.x, q.y - .56, p.z - .34 * r * r);
  float d = ell(k, vec3(.33, .47, .05)); d = smax(d, -(length(k.xy - vec2(0, .52)) - .13), .05); return d * .55; }
vec2 bloom(vec3 p, float s, float o) { p /= s; float b = length(p) - 1.25; if (b > .3) return vec2(b * s, 1.); vec2 d = vec2(petals(p, o), 1.);
  vec2 c = pol(p.xy, 9.); d = U(d, vec2(cap(vec3(c, p.z), vec3(0, .02, .05), vec3(0, .27, .3), .014), 2.)); d = U(d, vec2(length(vec3(c, p.z) - vec3(0, .28, .31)) - .038, 3.)); d = U(d, vec2(length(p - vec3(0, 0, .05)) - .1, 2.)); d.x *= s; return d; }
`;
const FUR = `float fur(vec3 p) { return .007 * vn(p * 42.) + .006 * vn(p * vec3(70., 24., 70.)); }
vec2 paws(vec3 p, float x, float y, float id) { vec3 w = vec3(abs(p.x), p.yz) - vec3(x, y + .012 * wv(1., .5), .15); w.xy = rot(-.32) * w.xy; float d = ell(w, vec3(.2, .165, .15)); vec3 t = w - vec3(0, .105, .06); t.x = abs(abs(t.x) - .062) - .034; d = smin(d, ell(t, vec3(.05, .085, .08)), .045); return vec2(d - fur(p) * .6, id); }
`;
const WRAP = (list, body) => `const vec4 E[${list.length}] = vec4[](${list.map((e) => `vec4(${e.map((x) => x.toFixed(3)).join(',')})`).join(',')});\n${body}`;
export const SCENES = {
crown: `
vec3 q3(vec3 p) { p -= vec3(-.04, .92 + .02 * wv(1., 0.), .16); p.xy = rot(.14 + .02 * wv(1., .2)) * p.xy; p.yz = rot(.24) * p.yz; return p / .86; }
vec2 map(vec3 p) {
  vec3 q = q3(p); float r = length(q.xz), a = atan(q.x, q.z), f = abs(fract(a * 7. / TAU + .5) - .5) * 2.; f = 1. - f; float top = .15 + .36 * pow(f, 1.5);
  float wall = max(max(abs(r - (.5 + q.y * .24)) - .022, q.y - top), -q.y) * .62 - .006;
  vec2 d = vec2(wall, 1.); d = U(d, vec2(length(vec2(r - .505, q.y)) - .055, 1.)); d = U(d, vec2(length(vec2(r - .54, q.y - .14)) - .028, 1.));
  vec3 b = q; b.xz = pol(b.xz, 7.); d = U(d, vec2(length(b - vec3(0, .55, .635)) - .062, 2.)); d = U(d, vec2(ell(b - vec3(0, .3, .575), vec3(.05, .07, .03)), 6.));
  vec3 e = q; e.xz = pol(e.xz, 14.); d = U(d, vec2(ell(e - vec3(0, .07, .54), vec3(.05, .043, .03)), 3. + mod(pid(q.xz, 14.), 2.)));
  d = U(d, vec2(ell(q - vec3(0, .12, 0), vec3(.46, .34, .46)), 5.)); d.x *= .86;
  d = U(d, vec2(ring(p, .05), 1.)); d = U(d, vec2(tor(p - vec3(0, 0, .035), 1.045, .022), 7.)); vec3 s = p; s.xy = pol(s.xy, 20.); d = U(d, vec2(length(s - vec3(0, 1.045, .05)) - .023, 2.));
  vec3 c = up(p, 180., 1.05); d = U(d, vec2(ell(c - vec3(0, 0, .09), vec3(.1, .13, .06)), 3.)); d = U(d, vec2(length(vec2(ell(c, vec3(.12, .15, .2)), c.z - .06)) - .025, 1.));
  return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return gold(); if (i == 2) return M(vec3(1., .9, .78), .14, .5); if (i == 3) return gem(vec3(.8, .01, .07)); if (i == 4) return gem(vec3(.02, .16, .85)); if (i == 6) return gem(vec3(.02, .6, .25)); if (i == 7) return M(vec3(.75, .33, .05), .3, 1.); return soft(vec3(.4, .01, .05), .4); }`,
cat: FUR + `
vec2 map(vec3 p) {
  float tw = .1 * smoothstep(.55, 1., wv(1., .1)) * step(0., p.x) + .02 * wv(1., .3); vec3 q = vec3(abs(p.x), p.yz) - vec3(.6, .8, .03); q.xy = rot(-.34 - tw) * q.xy; q.yz = rot(-.1) * q.yz;
  float tri = ext(max(max(abs(q.x) * .86 + q.y * .5 - .33, -q.y - .16), abs(q.x) - .36), q.z, .12, .09); float inn = ext(max(abs(q.x + .01) * .86 + q.y * .5 - .2, -q.y - .06), q.z - .1, .1, .06);
  vec2 d = vec2(smax(tri, -inn, .03) - fur(p), 1.); d = U(d, vec2(max(inn + .012, q.z - .055), 2.));
  d = U(d, vec2(ring(p, .062) - fur(p), 1.)); d = U(d, paws(p, .43, -.95, 3.));
  vec3 b = p - vec3(0, -1.13, .17); b.xy = rot(.25 * wv(2., 0.)) * b.xy; float bl = length(b) - .155; bl = smax(bl, -box(b - vec3(0, -.1, .1), vec3(.08, .013, .3), .01), .01); bl = smax(bl, -(length(b - vec3(0, -.06, .15)) - .036), .01); d = U(d, vec2(min(bl, length(vec2(length(b.xz) - .152, b.y - .02)) - .02), 4.));
  vec3 k = p - vec3(0, -.97, .2); k.x = abs(k.x); d = U(d, vec2(smin(ell(k - vec3(.14, .01, 0), vec3(.14, .1, .05)), length(k) - .055, .03), 5.));
  return d;
}
Mat mat(int i, vec3 p) { float n = vn(p * vec3(60., 18., 60.)); if (i == 1) return soft(mix(vec3(.018, .016, .03), vec3(.05, .045, .075), n), .15); if (i == 2) return soft(vec3(.85, .22, .33), .7); if (i == 3) return soft(mix(vec3(.72, .69, .72), vec3(.95), n), .4); if (i == 4) return gold(); return gloss(vec3(.75, .01, .07)); }`,
sakura: SAKURA + WRAP([[214, 1.08, .16, .40], [246, 1.12, .1, .3], [183, 1.1, .12, .29], [272, 1.06, .15, .33], [304, 1.1, .08, .25], [157, 1.08, .14, .33], [132, 1.12, .06, .21], [328, 1.08, .08, .19]], `
vec2 map(vec3 p) {
  float a = atan(p.x, p.y), rr = 1.07 + .035 * sin(a * 7.) + .02 * sin(a * 17.); float th = .055 * smoothstep(-.15, -.9, a) + .055 * smoothstep(1.7, 2.6, a), l = length(vec2(length(p.xy) - rr, p.z));
  vec2 d = vec2(th > .003 ? (l - th - .012 * vn(p * 14.)) * .7 : max(l - .01, .03), 4.);
  for (int i = 0; i < 8; i++) { vec4 e = E[i]; vec3 q = at(p, e.x, e.y); q.z -= e.z; q.yz = rot(.35 * sin(e.x)) * q.yz; q.xz = rot(-.3 * cos(e.x * 1.7) + .06 * wv(1., e.x * .013)) * q.xz; d = U(d, bloom(q, e.w, e.x)); }
  for (int i = 0; i < 3; i++) { float f = float(i), k = fract(T + f / 3.); vec3 q = p - vec3(1.25 - k * .5 + .14 * sin(k * 9. + f * 2.), .95 - k * 2.4, .22); float s = max(smoothstep(0., .12, k) * smoothstep(1., .85, k), .02); q.xy = rot(k * TAU + f) * q.xy; q.yz = rot(k * TAU + f * 2.) * q.yz; q.z -= q.y * q.y * 2.; d = U(d, vec2(ell(q, vec3(.075, .11, .016) * s) * .6, 1.)); }
  return d;
}
Mat mat(int i, vec3 p) { if (i == 1) { Mat m = soft(mix(vec3(1., .33, .52), vec3(1., .66, .77), smoothstep(.2, .8, vn(p * 5.))), .8); m.r = .4; return m; } if (i == 2) return soft(vec3(.75, .04, .2), .4); if (i == 3) return lamp(vec3(.8, .42, .06)); return M(mix(vec3(.07, .03, .02), vec3(.2, .1, .06), vn(p * 30.)), .8, 0.); }`),
roses: `
vec2 rose(vec3 p, float s) { p /= s; float r = length(p.xy), a = atan(p.x, p.y); if (length(p) > 1.5) return vec2((length(p) - 1.2) * s, 1.); float sp = a / TAU + log(r + .08) * 1.15; float f = fract(sp * 2.), w = .07 * smoothstep(.0, .25, f) * (1. - f) * smoothstep(.05, .5, r); float lob = .06 * sin(a * 5. + r * 9.) * smoothstep(.5, 1., r);
  float d = ell(p, vec3(1. + lob, 1. + lob, .72)) - w * 1.6 + .05 * smoothstep(.1, 0., f) * smoothstep(.1, .3, r); return vec2(d * .5 * s, 1.); }
` + WRAP([[205, 1.04, .14, .3], [238, 1.08, .08, .21], [172, 1.08, .08, .22], [262, 1.06, .1, .16], [148, 1.07, .1, .16], [28, 1.05, .12, .22], [52, 1.09, .06, .14], [4, 1.09, .05, .14]], `
vec2 map(vec3 p) {
  float a = atan(p.x, p.y); vec3 v = p; vec2 h = vec2(length(p.xy) - 1.05, p.z); vec2 h1 = h - .035 * vec2(cos(a * 9.), sin(a * 9.)), h2 = h + .035 * vec2(cos(a * 9.), sin(a * 9.)); vec2 d = vec2((min(length(h1), length(h2)) - .032) * .75, 2.);
  vec3 t = p; t.xy = pol(t.xy, 19.); d = U(d, vec2(cone(t, vec3(0, 1.08, .02), vec3(.03, 1.17, .05), .022, .002), 2.));
  for (int i = 0; i < 8; i++) { vec4 e = E[i]; vec3 q = at(p, e.x, e.y); q.z -= e.z; q.xy *= 1. + .02 * wv(1., e.x * .01); d = U(d, rose(q, e.w));
    vec3 l = q; l.x = abs(l.x) - e.w * .95; l.y -= e.w * .35; l.xy = rot(.95) * l.xy; l.z += .06; d = U(d, vec2(leafs(l, e.w * .62), 3.)); }
  return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return soft(mix(vec3(.5, .003, .02), vec3(.85, .02, .07), vn(p * 6.)), .5); if (i == 2) return soft(vec3(.05, .16, .04), .2); return soft(mix(vec3(.03, .2, .05), vec3(.08, .38, .1), vn(p * 9.)), .5); }`),
laurel: `
vec2 map(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz); float a = atan(q.x, q.y); vec2 d = vec2(max(length(vec2(length(q.xy) - 1.06, q.z)) - .026, .12 - a) , 1.);
  float n = 13., s = 2.72 / n, id = clamp(floor((a - .28) / s + .5), 0., n - 1.);
  for (int j = -1; j < 2; j++) { float k = clamp(id + float(j), 0., n - 1.), an = .28 + k * s; vec3 l = at(q, degrees(an), 1.06); float z = .8 + .25 * sin(k / n * PI);
    for (int m = 0; m < 2; m++) { vec3 o = l; float sd = m == 0 ? 1. : -1.; o.xy = rot(-1.57 + sd * .62) * o.xy; o.yz = rot(.18 * sd + .05 * wv(1., k * .09)) * o.yz; o.y -= .15 * z; o.z -= .05; d = U(d, vec2(leafs(o, .155 * z), 1.)); }
    vec3 b = l - vec3(-.05, .02, .07); d = U(d, vec2(length(b) - .03, 2.)); }
  vec3 c = up(p, 180., 1.08) - vec3(0, 0, .1); d = U(d, vec2(star(c - vec3(0, 0, .06), .17), 3.)); d = U(d, vec2(length(vec2(length(c.xy) - .2, c.z)) - .035, 1.)); d = U(d, vec2(ell(c, vec3(.19, .19, .05)), 4.));
  vec3 r = vec3(abs(c.x), c.yz); d = U(d, vec2(ext(max(abs(r.x - .16 - (r.y + .3) * -.35) - .06, abs(r.y + .28) - .16), r.z + .03, .02, .015) * .8, 5.));
  return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return gold(); if (i == 2) return gem(vec3(.75, .02, .05)); if (i == 3) return M(vec3(1., .8, .4), .12, 1.); if (i == 4) return gloss(vec3(.02, .05, .25)); return soft(vec3(.55, .01, .04), .3); }`,
demon: `
vec2 map(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz); float h = horn(q, vec3(.5, .84, .1), vec3(1.02, 1.05, .22), vec3(.78, 1.62, .12), .17, 62.); vec2 d = vec2(h, 1.); d = U(d, vec2(ell(q - vec3(.5, .86, .08), vec3(.21, .15, .14)) - .02 * vn(p * 12.), 2.));
  float n = fbm(p * 4.5 + 3.); d = U(d, vec2((ring(p, .085) - .05 * n + .015) * .7, 2.)); vec3 s = p; s.xy = pol(s.xy, 15.); d = U(d, vec2(cone(s, vec3(0, 1.08, 0), vec3(0, 1.22, .02), .05, .003), 2.));
  vec3 t = p - vec3(.86, -.76, .02); t.xy = rot(.1 * wv(1., 0.)) * t.xy; vec2 b = bez(t, vec3(-.1, .05, 0), vec3(.62, -.42, .1), vec3(.5, .34, .1)); d = U(d, vec2((b.x - mix(.06, .026, b.y)) * .9, 3.));
  vec3 e = t - vec3(.47, .42, .1); e.xy = rot(-.15) * e.xy; float sp = max(max(abs(e.x) * .86 + e.y * .5 - .11, -e.y - .05 - abs(e.x) * .55), 0.) ; d = U(d, vec2(ext(max(abs(e.x) * .86 + e.y * .5 - .11, -e.y - .05 - abs(e.x) * .55), e.z, .04, .03) * .8, 3.));
  float g = length(vec2(length(p.xy) - 1.06, p.z)); GL += vec3(.95, .09, .02) * .0011 * (.8 + .3 * wv(1., .25)) / (g * g + .025);
  return d;
}
Mat mat(int i, vec3 p) { if (i == 1) { float k = smoothstep(.95, 1.5, p.y + .15 * vn(p * 6.)); return M(mix(vec3(.45, .008, .014), vec3(.012, .005, .008), k), .2, .1); } if (i == 2) { float n = fbm(p * 4.5 + 3.), c = smoothstep(.055, .0, abs(n - .47)); Mat m = M(vec3(.03, .012, .016), .5, .2); m.e = vec3(3., .38, .02) * c * (.75 + .25 * wv(1., n)); return m; } return gloss(vec3(.5, .008, .015)); }`,
angel: `
float wing(vec3 p) { float d = 9.; for (int i = 0; i < 8; i++) { float f = float(i) / 7.; vec3 q = p - vec3(.03 + f * .03, .1 - f * .17, -.02 * f); q.xy = rot(-1.12 - f * 1.02) * q.xy; float L = mix(.47, .2, f); q.y -= L; q.z += .22 * q.y * q.y; d = min(d, ell(q, vec3(.105, L, .034))); }
  for (int i = 0; i < 6; i++) { float f = float(i) / 5.; vec3 q = p - vec3(.02 + f * .02, .09 - f * .13, .045); q.xy = rot(-1.05 - f * .95) * q.xy; float L = mix(.27, .12, f); q.y -= L; q.z += .3 * q.y * q.y; d = min(d, ell(q, vec3(.085, L, .034))); } return smin(d, ell(p - vec3(.06, .06, .05), vec3(.12, .1, .07)), .06) * .75; }
vec2 map(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz) - vec3(.9, .1, .0); q.xz = rot(-.22 + .24 * wv(1., 0.)) * q.xz; q.xy = rot(.1 * wv(1., .15)) * q.xy; vec2 d = vec2(wing(q) + .004 * sin(q.x * 60. + q.y * 40.), 1.);
  d = U(d, vec2(ring(p, .042), 2.)); vec3 h = p - vec3(0, 1.38 + .035 * wv(1., .3), .1); h.yz = rot(1.2) * h.yz; d = U(d, vec2(tor(h, .42, .05), 3.)); float g = length(vec2(length(h.xy) - .42, h.z)); GL += vec3(1., .66, .2) * .0011 / (g * g + .012);
  vec3 c = up(p, 180., 1.05) - vec3(0, 0, .08); d = U(d, vec2(ell(c, vec3(.075, .1, .05)), 4.)); vec3 s = p; s.xy = pol(s.xy, 16.); d = U(d, vec2(length(s - vec3(0, 1.045, .035)) - .022, 5.));
  return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return soft(mix(vec3(.7, .76, .95), vec3(1.), smoothstep(.95, 1.5, abs(p.x))), .7); if (i == 2) return gold(); if (i == 3) return lamp(vec3(1.7, 1.05, .32)); if (i == 4) return gem(vec3(.15, .45, .95)); return M(vec3(1., .95, .88), .12, .4); }`,
fire: `
float flame(vec2 u, float s, float sp) { float a = atan(u.x, u.y), r = length(u); vec3 q = vec3(u * 2.3, 0.); vec2 up2 = vec2(0, 1); float k = T; float n1 = fbm(vec3(u * s - vec2(0, k * sp), k)), n2 = fbm(vec3(u * s - vec2(0, (k - 1.) * sp), k - 1.)); float n = mix(n1, n2, k); float top = .30 + .34 * smoothstep(-.8, 1., u.y / max(r, .01)); return clamp(1. - (r - .99) / (top * (.25 + 1.55 * n)), 0., 1.) * smoothstep(.93, 1.02, r); }
vec4 fl(vec2 u, float o) { float f = flame(u, 3.4, 3.), g = flame(u * 1.05 + 9. * 0., 6., 4.); f = f * .75 + g * .4; f *= f * 1.5; vec3 c = mix(vec3(.5, .02, 0.), vec3(1., .22, .01), smoothstep(.02, .3, f)); c = mix(c, vec3(1., .6, .08), smoothstep(.25, .62, f)); c = mix(c, vec3(1., .94, .6), smoothstep(.6, 1.1, f)); return vec4(c, smoothstep(.015, .24, f) * o); }
vec4 back(vec2 u) { return fl(u, 1.); }
vec4 front(vec2 u) { vec4 c = fl(u, .82); float m = smoothstep(1.02, 1.16, length(u)); c.a *= m; for (int i = 0; i < 14; i++) { float f = float(i), k = fract(T + h21(vec2(f, 1.))), a = h21(vec2(f, 3.)) * TAU; vec2 q = vec2(sin(a), cos(a)) * 1.1 + vec2(.12 * sin(k * 7. + f), k * (.5 + .6 * h21(vec2(f, 7.)))); float d = length(u - q); float s = smoothstep(.022 * (1. - k), 0., d); c.rgb = mix(c.rgb, vec3(1., .75, .3), s); c.a = max(c.a, s); } c.rgb *= c.a; return c; }
vec2 map(vec3 p) { float n = fbm(p * 5.); vec2 d = vec2((ring(p, .08) - .06 * n + .02) * .7, 1.); float g = length(vec2(length(p.xy) - 1.05, p.z)); GL += vec3(1., .24, .02) * .0016 / (g * g + .02); return d; }
Mat mat(int i, vec3 p) { float n = fbm(p * 5.), c = smoothstep(.09, 0., abs(n - .48)); Mat m = M(vec3(.03, .015, .012), .6, .1); m.e = mix(vec3(2.2, .3, .02), vec3(3., 1.2, .2), c) * (c + .12) * (.8 + .2 * wv(2., n)); return m; }`,
ice: `
float cry(vec3 p, float r, float h) { p.xz = pol(rot(.3) * p.xz, 6.); float tip = dot(vec2(p.z, p.y - h), normalize(vec2(2.6, 1.))) - r * .3; return max(max(p.z - r * (.75 + .3 * clamp(p.y / h, 0., 1.)), tip), -p.y - .12); }
` + WRAP([[180, 1.14, 0, .3], [164, .98, .1, .5], [197, .92, -.12, .45], [148, .78, .12, .15], [213, .84, -.1, .2], [132, .56, .15, .5], [230, .64, -.1, .5], [172, .66, .34, .85], [189, .6, -.38, .85], [246, .44, .1, .3], [115, .42, -.1, .3], [20, .54, .15, .3], [6, .36, -.3, .4], [36, .36, .4, .5]], `
vec2 map(vec3 p) {
  float a = atan(p.x, p.y); vec2 d = vec2((ring(p, .05 + .03 * smoothstep(.2, 1., -p.y)) - .035 * vn(p * 8.) + .01) * .75, 2.);
  for (int i = 0; i < 14; i++) { vec4 e = E[i]; vec3 q = at(p, e.x, 1.); q.xy = rot(e.z) * q.xy; q.yz = rot(e.w) * q.yz; d = U(d, vec2(cry(q, .115 * e.y, .56 * e.y) * .85, 1.)); }
  float g = length(vec2(length(p.xy) - 1.05, p.z)); GL += vec3(.08, .34, .75) * .001 / (g * g + .03); return d;
}
Mat mat(int i, vec3 p) { float s = pow(clamp(wv(1., -(p.x + p.y) * .22), 0., 1.), 12.); if (i == 1) { Mat m = M(mix(vec3(.03, .22, .62), vec3(.35, .78, 1.), smoothstep(.95, 1.7, length(p.xy)) + .3 * vn(p * 6.) - .1), .04, .15); m.s = .8; m.e = vec3(.01, .07, .18) + vec3(.7, .9, 1.) * s * .6; AF = .86; return m; } return soft(vec3(.72, .87, 1.), .7); }`),
};
