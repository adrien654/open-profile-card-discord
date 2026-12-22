const PAWS = `float fur(vec3 p) { return .007 * vn(p * 42.) + .006 * vn(p * vec3(70., 24., 70.)); }
vec2 paws(vec3 p, float x, float y, float id) { vec3 w = vec3(abs(p.x), p.yz) - vec3(x, y + .012 * wv(1., .5), .15); w.xy = rot(-.32) * w.xy; float d = ell(w, vec3(.2, .165, .15)); vec3 t = w - vec3(0, .105, .06); t.x = abs(abs(t.x) - .062) - .034; d = smin(d, ell(t, vec3(.05, .085, .08)), .045); return vec2(d - fur(p) * .6, id); }
`;
export const CLOUD = `float cloud(vec3 p, float s) { p /= s; float d = ell(p, vec3(.62, .3, .3)); d = smin(d, length(p - vec3(-.3, .16, 0)) - .3, .1); d = smin(d, length(p - vec3(.12, .27, 0)) - .36, .1); d = smin(d, length(p - vec3(.46, .08, .02)) - .25, .1); d = smin(d, length(p - vec3(-.58, -.02, 0)) - .2, .1); return smax(d, -p.y - .2, .12) * s; }
`;
export const SCENES2 = {
night: CLOUD + `
vec2 map(vec3 p) {
  vec2 d = vec2(ring(p, .035), 1.); vec3 m = p - vec3(-.66, .72 + .02 * wv(1., 0.), .16); m.xy = rot(-.35 + .04 * wv(1., .2)) * m.xy; float c = ext(max(length(m.xy) - .5, .41 - length(m.xy - vec2(.2, .06))), m.z, .1, .085); d = U(d, vec2(c + .004 * vn(m * 22.), 2.));
  d = U(d, vec2(cloud(p - vec3(.52, -.93 + .015 * wv(1., .4), .12), .5), 3.)); d = U(d, vec2(cloud(p - vec3(-.35, -1.08 + .015 * wv(1., .7), .16), .36), 3.));
  for (int i = 0; i < 4; i++) { float f = float(i); vec2 c2 = vec2(.38 + f * .2, .985 - f * f * .062 - f * .03); float L = .22 + .13 * mod(f * 2.3, 1.7); vec3 s = p - vec3(c2, .1); s.xy = rot(.07 * wv(1., f * .3)) * s.xy; d = U(d, vec2(max(length(s.xz) - .007, abs(s.y + L * .5) - L * .5), 1.)); s.y += L + .08; s.xz = rot(.6 * wv(1., f * .21)) * s.xz; d = U(d, vec2(star(s, .1), 4.)); }
  vec3 z = m - vec3(.3, .0, .02); d = U(d, vec2(star(z, .16), 4.)); GL += vec3(1., .75, .3) * .0006 / (c * c + .02); return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return M(vec3(.5, .55, 1.), .2, 1.); if (i == 2) { Mat m = soft(vec3(1., .7, .25), .6); m.r = .35; m.e = vec3(.28, .16, .03); return m; } if (i == 3) return soft(vec3(.55, .56, .95), .9); Mat m = gold(); m.e = vec3(.35, .22, .04); return m; }`,
orbit: `
vec2 map(vec3 p) {
  vec2 d = vec2(ring(p, .03), 1.); vec3 q = p; q.xy = rot(-.38) * q.xy; q.yz = rot(1.22) * q.yz; float r = length(q.xy), a = atan(q.x, q.y); float disc = max(abs(q.z) - .012, max(1.24 - r, r - 1.68)) ; disc = max(disc, .012 - abs(r - 1.42)); d = U(d, vec2(disc * .8, 2.));
  for (int i = 0; i < 3; i++) { float f = float(i), an = TAU * (T + f / 3.); vec3 s = q - vec3(sin(an), cos(an), 0.) * (1.46 + .05 * f); float R = .17 - .045 * f; d = U(d, vec2(length(s) - R - .01 * vn(s * 14.), 3. + f)); }
  vec3 n = p - vec3(-.95, .93, .12); n.xy = rot(.4) * n.xy; n.xz = rot(TAU * T) * n.xz; d = U(d, vec2(length(n) - .27, 6.)); GL += vec3(.42, .22, 1.) * .0007 / (pow(length(vec2(length(p.xy) - 1.05, p.z)), 2.) + .02); return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return M(vec3(.7, .6, 1.), .15, 1.); if (i == 2) { vec3 q = p; q.xy = rot(-.38) * q.xy; q.yz = rot(1.22) * q.yz; float r = length(q.xy); Mat m = soft(mix(vec3(.45, .22, .85), vec3(1., .72, .45), .5 + .5 * sin(r * 46.)), .6); m.e = m.a * .22; AF = .8; return m; } if (i == 3) return gloss(mix(vec3(.9, .32, .08), vec3(1., .75, .4), vn(p * vec3(2., 20., 2.)))); if (i == 4) return gloss(mix(vec3(.02, .3, .8), vec3(.1, .8, .45), step(.52, fbm(p * 7.)))); if (i == 5) return soft(vec3(.75, .72, .8), .2); return gloss(mix(vec3(.4, .1, .75), vec3(.95, .45, .8), .5 + .5 * sin(p.y * 26. + 4. * fbm(p * 5.)))); }`,
hud: `
vec2 map(vec3 p) {
  vec2 d = vec2(9., 1.); float r = length(p.xy), a = atan(p.x, p.y);
  vec3 q = p; q.xy = rot(TAU * T / 3.) * q.xy; float a1 = abs(fract(atan(q.x, q.y) / TAU * 3.) - .5) / 3. * TAU * 1.13; d = U(d, vec2(ext(max(abs(r - 1.13) - .06, a1 - .82), p.z, .055, .02), 1.)); d = U(d, vec2(ext(max(abs(r - 1.13) - .02, a1 - .74), p.z - .05, .02, .008), 2.));
  d = U(d, vec2(ext(abs(r - 1.03) - .02, p.z, .05, .015), 3.)); vec3 k = p; k.xy = rot(-TAU * T / 12.) * k.xy; k.xy = pol(k.xy, 12.); d = U(d, vec2(box(k - vec3(0, 1.24, 0), vec3(.012, .028, .02), .006), 2.));
  vec3 c = vec3(abs(p.x), abs(p.y), p.z) - vec3(.98, .98, .06); c.xy = rot(-PI / 4.) * c.xy; float br = ext(max(max(abs(c.x) * .7 + c.y - .02, -c.y - abs(c.x) * .7 - .08), abs(c.x) - .3), c.z, .045, .015); d = U(d, vec2(br * .75, 1.)); d = U(d, vec2(ext(max(max(abs(c.x) * .7 + c.y + .018, -c.y - abs(c.x) * .7 - .045), abs(c.x) - .24), c.z - .045, .012, .005) * .75, 2.));
  float g = min(abs(r - 1.13), 1.); GL += vec3(.05, .6, 1.) * .0008 / (g * g + p.z * p.z + .012); return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return M(vec3(.16, .2, .28), .3, .9); if (i == 2) return lamp(vec3(.12, 1.25, 2.1) * (.85 + .25 * wv(2., p.x))); return M(vec3(.5, .6, .72), .18, 1.); }`,
headset: `
vec2 map(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz); float r = length(p.xy), a = atan(q.x, q.y); float band = ext(max(abs(r - 1.22) - .06, a - 1.42), p.z, .13, .05); vec2 d = vec2(band, 1.); d = U(d, vec2(ext(max(abs(r - 1.12) - .05, a - .72), p.z, .15, .045), 2.)); d = U(d, vec2(ext(max(abs(r - 1.285) - .012, a - 1.2), p.z, .03, .008), 3.));
  vec3 c = q - vec3(1.12, -.02, .02); c.xy = rot(.06) * c.xy; float cup = ext(box2(c.zy, vec2(.2, .3)) - .1, c.x, .1, .05); d = U(d, vec2(cup, 1.)); vec3 e = c + vec3(.13, 0, 0); d = U(d, vec2(ext(box2(e.zy, vec2(.18, .28)) - .1, e.x, .07, .06), 2.));
  float lr = ext(abs(box2(c.zy, vec2(.13, .22)) - .05) - .014, c.x - .1, .022, .008); d = U(d, vec2(lr, 3.)); vec3 f = q - vec3(1.12, -.02, .335); d = U(d, vec2(ext(abs(length(f.xy * vec2(1.6, .75)) - .13) - .015, f.z, .02, .008) * .6, 3.));
  if (p.x < 0.) { vec2 b = bez(p, vec3(-1.12, -.3, .2), vec3(-1.05, -.98, .34), vec3(-.4, -.86, .42)); d = U(d, vec2(b.x - .026, 2.)); vec3 m = p - vec3(-.36, -.85, .43); m.xy = rot(-.15) * m.xy; d = U(d, vec2(cap(m, vec3(-.07, 0, 0), vec3(.07, 0, 0), .062), 2.)); d = U(d, vec2(length(m - vec3(.1, .02, .06)) - .02, 4.)); }
  GL += (.5 + .5 * cos(TAU * (T + p.y * .25 + vec3(0, .33, .67)))) * .0011 / (min(lr, abs(r - 1.285)) * .9 + .06) * .35; return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return M(vec3(.05, .045, .075), .28, .3); if (i == 2) return soft(vec3(.02, .02, .03), .1); if (i == 4) return lamp(vec3(2.5, .1, .1)); return lamp((.5 + .5 * cos(TAU * (T + p.y * .25 + vec3(0, .33, .67)))) * 1.9 + .1); }`,
butterflies: `
vec2 bfly(vec3 p, float s, float ph, float id) { p /= s; float b = length(p) - 1.3; if (b > .3) return vec2(b * s, id); vec2 d = vec2(cap(p, vec3(0, -.32, 0), vec3(0, .26, 0), .055), 9.); vec3 q = vec3(abs(p.x), p.yz); d = U(d, vec2(bez(q, vec3(.02, .28, .02), vec3(.06, .5, .06), vec3(.2, .6, .1)).x - .014, 9.));
  q.xz = rot(-.55 - .5 * wv(3., ph)) * q.xz; vec2 u = rot(-.85) * (q.xy - vec2(.03, .08)); float w = max(length((u - vec2(0, .5)) * vec2(1.35, 1.)) - .52, -.05 - q.x); vec2 l = rot(-2.2) * (q.xy - vec2(.03, .0)); w = min(w, length((l - vec2(0, .34)) * vec2(1.25, 1.)) - .36); float t = ext(w, q.z, .022, .018); d = U(d, vec2(t * .7, id)); d.x *= s; return d; }
vec2 map(vec3 p) {
  float a = atan(p.x, p.y); vec2 h = vec2(length(p.xy) - 1.05, p.z), o = .03 * vec2(cos(a * 8.), sin(a * 8.)); vec2 d = vec2((min(length(h - o), length(h + o)) - .026) * .75, 1.);
  float n = 22., id = floor(a / TAU * n + .5); for (int j = -1; j < 2; j++) { float k = id + float(j), an = k * 360. / n; vec3 l = at(p, an, 1.06); float sd = mod(k, 2.) * 2. - 1.; l.xy = rot(sd * .8 + (sd > 0. ? 0. : PI * .0)) * l.xy; l.y -= .11; l.z -= .03; d = U(d, vec2(leafs(l, .125 + .03 * sin(k * 2.1)), 2.)); }
  vec3 b = p - vec3(.8, .84 + .03 * wv(1., 0.), .3); b.xy = rot(-.5) * b.xy; b.yz = rot(.35) * b.yz; d = U(d, bfly(b, .44, 0., 3.)); b = p - vec3(-1.02, -.32 + .03 * wv(1., .4), .26); b.xy = rot(.6) * b.xy; b.yz = rot(.3) * b.yz; d = U(d, bfly(b, .29, .3, 4.)); b = p - vec3(.45, -1.06 + .02 * wv(1., .7), .26); b.xy = rot(-.3) * b.xy; b.yz = rot(.4) * b.yz; d = U(d, bfly(b, .25, .6, 5.));
  return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return soft(vec3(.13, .16, .05), .2); if (i == 2) return soft(mix(vec3(.05, .3, .06), vec3(.2, .55, .12), vn(p * 8.)), .6); if (i == 9) return gloss(vec3(.03, .02, .03)); vec3 c = i == 3 ? vec3(.02, .35, 1.) : i == 4 ? vec3(1., .2, .55) : vec3(1., .55, .05); float v = fbm(p * 16.); Mat m = M(mix(c, c * .12, smoothstep(.55, .62, v)), .2, .35); m.s = .7; m.e = c * .28 * smoothstep(.6, .5, v); return m; }`,
pixel: `
vec2 map(vec3 p) {
  float s = .115; vec2 d = vec2(9., 1.); vec2 c0 = floor(p.xy / s) ;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = (c0 + vec2(x, y) + .5) * s; float r = length(c); if (abs(r - 1.08) < .075) { float h = h21(floor(c / s) + 50.); float z = .05 * h + .03 * wv(1., h); d = U(d, vec2(box(vec3(p.xy - c, p.z - z), vec3(s * .47), .012), 1. + step(.72, h))); } }
  d.x = min(d.x, max(abs(length(p.xy) - 1.08) - .02, .05)); 
  vec3 q = p - vec3(-.72, .82 + .03 * floor(2.5 + 2.5 * wv(1., 0.)) / 5., .3); float k = .092; vec2 u = floor(q.xy / k); 
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = u + vec2(x, y); float ax = abs(g.x + .5); bool on = g.y >= -4. && g.y <= 2. && (g.y == 2. ? (ax > .9 && ax < 3.) : g.y > -1. ? ax < 4. : ax < 4. + g.y + .5 ); if (on) d = U(d, vec2(box(q - vec3((g + .5) * k, 0.), vec3(k * .48), .01), (g == vec2(-3., 1.) || g == vec2(-2., 1.) && false) ? 4. : 3.)); }
  return d;
}
Mat mat(int i, vec3 p) { float h = h21(floor(p.xy / .115) + 9.); if (i == 1) return gloss(mix(vec3(.02, .42, .12), vec3(.1, .8, .25), h)); if (i == 2) { Mat m = lamp(vec3(.1, 1.4, .4) * (.6 + .5 * wv(1., h))); return m; } if (i == 4) return gloss(vec3(1.)); return gloss(vec3(.85, .02, .08)); }`,
hearts: `
vec2 map(vec3 p) {
  vec2 d = vec2(ring(p, .045), 1.); const vec4 H[9] = vec4[](vec4(210., 1.06, .3, .2), vec4(238., 1.1, .2, -.35), vec4(184., 1.1, .2, .35), vec4(262., 1.08, .13, .2), vec4(160., 1.1, .12, -.3), vec4(28., 1.06, .27, -.25), vec4(54., 1.11, .16, .35), vec4(2., 1.1, .14, .1), vec4(286., 1.08, .09, .3));
  for (int i = 0; i < 9; i++) { vec4 h = H[i]; float bt = 1. + .07 * pow(max(wv(1., h.x * .003), 0.), 3.); vec3 q = up(p, h.x, h.y) - vec3(0, 0, .1 + h.z * .3); q.xy = rot(h.w) * q.xy; q.xz = rot(.25 * wv(1., h.x * .01)) * q.xz; d = U(d, vec2(heart(q, h.z * 1.25 * bt) * .85, 2. + mod(float(i), 3.))); }
  return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return M(vec3(1., .62, .55), .16, 1.); Mat m = gloss(i == 2 ? vec3(.88, .01, .09) : i == 3 ? vec3(1., .22, .42) : vec3(1., .55, .68)); m.r = .09; m.s = .6; return m; }`,
santa: `
vec2 map(vec3 p) {
  vec2 d = vec2(ring(p, .05), 1.); vec3 w = p; float a = atan(p.x, p.y); d = U(d, vec2(length(vec2(length(p.xy) - 1.045 - .045 * cos(a * 14.), p.z - .045 * sin(a * 14.))) * .8 - .034, 2.));
  vec3 h = p - vec3(-.08, .82, .12); h.xy = rot(.2) * h.xy; h.yz = rot(.15) * h.yz; float x = length(h.xz); float body = cone(h, vec3(0, .06, 0), vec3(.16, .5, -.03), .56, .26); vec2 b = bez(h, vec3(.12, .46, -.02), vec3(.44, .92, .02), vec3(.82 + .02 * wv(1., 0.), .24 + .03 * wv(1., .1), .12)); float tp = b.x - mix(.29, .06, b.y); body = smin(body, tp, .12); body = max(body, -h.y - .02); d = U(d, vec2((body - .008 * vn(h * 20.)) * .9, 3.));
  float br = length(vec2(x - .56, h.y)) - .125 - .03 * vn(h * 16.) - .012 * vn(h * 44.); d = U(d, vec2(br * .8, 4.)); vec3 k = h - vec3(.86 + .02 * wv(1., 0.), .14 + .03 * wv(1., .1), .14); d = U(d, vec2((length(k) - .14 - .03 * vn(k * 18.) - .01 * vn(k * 50.)) * .8, 4.));
  float n = 14., id = floor(a / TAU * n + .5); vec3 l = at(p, id * 360. / n, 1.05) - vec3(0, 0, .09); if (p.y < .62) d = U(d, vec2(ell(l, vec3(.045, .062, .045)), 5. + mod(id + 28., 4.)));
  vec3 s = up(p, 180., 1.09); float sn = smin(ell(s - vec3(0, .02, .04), vec3(.4, .1, .12)), ell(s - vec3(.25, -.0, .05), vec3(.24, .08, .1)), .08); d = U(d, vec2(sn - .015 * vn(p * 12.), 4.));
  return d;
}
Mat mat(int i, vec3 p) { float a = atan(p.x, p.y); if (i == 1) return soft(vec3(.03, .2, .06), .3); if (i == 2) return gold(); if (i == 3) return soft(vec3(.72, .008, .02), .35); if (i == 4) return soft(vec3(.93, .94, 1.), .7); float on = .35 + .9 * step(0., wv(2., float(i) * .25)); vec3 c = i == 5 ? vec3(1.6, .08, .05) : i == 6 ? vec3(.1, 1.3, .2) : i == 7 ? vec3(1.6, .9, .1) : vec3(.1, .5, 1.8); return lamp(c * on); }`,
pumpkin: `
float bat(vec3 p, float ph) { vec3 q = vec3(abs(p.x), p.yz); float d = smin(ell(p, vec3(.07, .1, .06)), length(p - vec3(0, .11, .01)) - .062, .03); d = min(d, cone(q, vec3(.03, .15, 0), vec3(.05, .22, 0), .022, .004)); q.xz = rot(.5 * wv(3., ph)) * q.xz; float w = max(length(q.xy - vec2(.2, -.05)) - .21, -(length(q.xy - vec2(.12, -.24)) - .13)); w = max(w, -(length(q.xy - vec2(.33, -.21)) - .12)); return min(d, ext(w, q.z, .014, .01)); }
vec2 map(vec3 p) {
  float a = atan(p.x, p.y); vec2 h = vec2(length(p.xy) - 1.05, p.z), o = .04 * vec2(cos(a * 6.), sin(a * 6.)); vec2 d = vec2((min(length(h - o), length(h + o)) - .038 - .014 * vn(p * 16.)) * .7, 1.);
  vec3 q = p - vec3(.62, -.84, .22); q.xz = rot(.25) * q.xz; q.xy = rot(.1) * q.xy; float b = atan(q.x, q.z), rd = 1. - .09 * pow(abs(sin(b * 5.)), .5) * -1. - .09; float pk = ell(q, vec3(.43, .36, .4) * (rd + .02)) ; pk = max(pk, -(length(q) - .3)); float face = 9.; vec3 e = vec3(abs(q.x), q.yz); vec2 t = e.xy - vec2(.15, .07); face = max(abs(t.x) * .9 + t.y * .55 - .055, -t.y - .055); face = min(face, max(abs(e.x) * .9 + (q.y + .03) * .6 - .025, -(q.y + .03) - .03)); float mo = max(abs(length(q.xy - vec2(0, .1)) - .27) - .048, q.y + .1); mo = max(mo, -max(abs(abs(q.x) - .075) - .028, abs(q.y + .13) - .035)); face = min(face, mo); pk = max(pk, -max(face, -q.z)); d = U(d, vec2(pk * .7, 2.)); d = U(d, vec2(length(q) - .285, 3.)); vec2 s = bez(q, vec3(0, .3, 0), vec3(0, .45, .02), vec3(-.13, .5, .06)); d = U(d, vec2((s.x - mix(.065, .04, s.y)) * .9, 1.));
  d = U(d, vec2(bat(p - vec3(-.86, .84 + .04 * wv(1., 0.), .22), 0.) * .8, 4.)); vec3 z = p - vec3(-1.18, .36 + .03 * wv(1., .5), .16); d = U(d, vec2(bat(z / .65, .4) * .52, 4.)); z = p - vec3(.52, 1.12 + .03 * wv(1., .3), .16); z.xy = rot(-.3) * z.xy; d = U(d, vec2(bat(z / .8, .7) * .64, 4.));
  GL += vec3(1., .42, .05) * .0011 / (dot(q, q) + .06); return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return M(mix(vec3(.05, .07, .02), vec3(.16, .13, .05), vn(p * 12.)), .7, 0.); if (i == 2) { Mat m = gloss(mix(vec3(.85, .2, .01), vec3(1., .36, .02), vn(p * 7.))); m.r = .35; return m; } if (i == 3) return lamp(vec3(2.6, 1.3, .2) * (.85 + .15 * wv(3., 0.))); return soft(vec3(.05, .02, .09), .3); }`,
bunny: PAWS + `
vec2 map(vec3 p) {
  float s = sign(p.x); vec3 q = vec3(abs(p.x), p.yz) - vec3(.36, .9, .02); q.xy = rot(-.16 - .05 * wv(1., .1 * s)) * q.xy; float flop = s > 0. ? .9 * smoothstep(.42, .9, q.y) : 0.; q.xy -= vec2(flop * .32, -flop * .18); q.z -= flop * .12;
  float o = ell(q - vec3(0, .42, 0), vec3(.185, .52, .1)); float inn = ell(q - vec3(0, .42, .075), vec3(.105, .4, .06)); vec2 d = vec2((smax(o, -inn, .04) - fur(p)) * .7, 1.); d = U(d, vec2((ell(q - vec3(0, .42, .035), vec3(.115, .41, .06))) * .7, 2.));
  d = U(d, vec2(ring(p, .066) - fur(p), 1.)); d = U(d, paws(p, .45, -.94, 1.)); vec3 c = p - vec3(0, -1.0, .24); c.xy = rot(1.15) * c.xy; d = U(d, vec2((cone(c, vec3(0, .18, 0), vec3(0, -.3, 0), .1, .02) + .006 * sin(c.y * 70.)), 3.)); for (int i = 0; i < 3; i++) { float f = float(i) - 1.; d = U(d, vec2(cone(c, vec3(0, .24, 0), vec3(f * .1, .46, .02), .035, .012), 4.)); }
  vec3 k = up(p, 318., 1.08) - vec3(0, 0, .14); vec2 u = pol(k.xy, 6.); d = U(d, vec2(ell(vec3(u, k.z) - vec3(0, .11, 0), vec3(.055, .085, .025)), 5.)); d = U(d, vec2(length(k - vec3(0, 0, .02)) - .052, 6.));
  return d;
}
Mat mat(int i, vec3 p) { float n = vn(p * vec3(60., 18., 60.)); if (i == 1) return soft(mix(vec3(.78, .74, .77), vec3(1.), n), .5); if (i == 2) return soft(vec3(1., .38, .48), .8); if (i == 3) return gloss(vec3(1., .3, .02)); if (i == 4) return soft(vec3(.12, .5, .08), .5); if (i == 5) return soft(vec3(.62, .5, 1.), .8); return gold(); }`,
bubbles: `
vec2 map(vec3 p) {
  vec2 d = vec2(ring(p, .03), 1.); for (int i = 0; i < 17; i++) { float f = float(i), h = h21(vec2(f, 2.)), h2 = h21(vec2(f, 5.)); float a = f * 137.5 * PI / 180.; float r = 1.02 + .34 * h2; vec3 c = vec3(sin(a) * r, cos(a) * r + .035 * wv(1., h), .16 * h - .02); float R = .07 + .15 * h * h + .02; d = U(d, vec2(length(p - c) - R - .004 * sin(p.y * 30. + TAU * T), 2.)); }
  vec3 s = p - vec3(-.7, -.9, .28); d = U(d, vec2(length(s) - .3 - .006 * wv(1., p.y), 2.)); s = p - vec3(.78, .82, .2); d = U(d, vec2(length(s) - .22, 2.)); return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return M(vec3(.6, .85, 1.), .1, 1.); vec3 c = .5 + .5 * cos(TAU * (p.x * .7 + p.y * .9 + p.z * 1.4 + .25 * vn(p * 5.) + T + vec3(0, .33, .67))); Mat m = M(c * .3, .04, .3); m.e = c * .12; AF = .13; return m; }`,
bolts: `
float blt(vec3 p, float s) { p /= s; vec2 q = p.xy; float d = max(max(dot(q - vec2(.13, .98), normalize(vec2(.95, -.42))), -(q.y + .02)), -dot(q - vec2(-.42, -.02), normalize(vec2(.88, -.48)))); d = max(d, q.y - .98); float e = max(max(dot(q - vec2(.42, .16), normalize(vec2(.9, -.52))), q.y - .16), -dot(q - vec2(-.3, -1.), normalize(vec2(.97, -.27)))); d = min(d, e); return ext(d, p.z, .13, .06) * s; }
vec2 map(vec3 p) {
  vec2 d = vec2(9., 1.); vec3 b = p - vec3(.83, .72, .25); b.xy = rot(-.3 + .03 * wv(2., 0.)) * b.xy; d = U(d, vec2(blt(b, .52), 1.)); b = p - vec3(-.88, -.72, .22); b.xy = rot(-.25 + .03 * wv(2., .5)) * b.xy; d = U(d, vec2(blt(b, .44), 1.)); b = p - vec3(-.72, .9, .16); b.xy = rot(.5) * b.xy; d = U(d, vec2(blt(b, .26), 1.)); b = p - vec3(.72, -.92, .16); b.xy = rot(.4) * b.xy; d = U(d, vec2(blt(b, .24), 1.));
  float a = atan(p.x, p.y); d = U(d, vec2(ring(p, .055), 2.)); float st = floor(T * 12.); float e = 9.; for (int i = 0; i < 2; i++) { float f = float(i); float w = .09 * (vn(vec3(a * 7. + f * 9., st, f)) * 2. - 1.) + .04 * (vn(vec3(a * 22., st + 5., f)) * 2. - 1.); w *= smoothstep(PI, 2.6, abs(a)); e = min(e, length(vec2(length(p.xy) - 1.06 - w, p.z - .08 + w * .4))); } d = U(d, vec2((e - .014) * .55, 3.)); GL += vec3(1., .72, .12) * .0007 / (e * e + .006); return d;
}
Mat mat(int i, vec3 p) { if (i == 1) { Mat m = M(vec3(1., .62, .05), .18, .6); m.e = vec3(.32, .16, 0.); return m; } if (i == 2) return M(vec3(.09, .08, .13), .3, .8); return lamp(vec3(2.6, 2.1, .9)); }`,
neon: `
vec2 map(vec3 p) {
  float a = atan(p.x, p.y) + TAU * T / 4.; vec2 h = vec2(length(p.xy) - 1.1, p.z); vec2 d = vec2(9., 1.); vec2 o = .085 * vec2(cos(a * 4.), sin(a * 4.)); float x = length(h - o) - .036, y = length(h + o) - .036; d = U(d, vec2(x * .8, 1.)); d = U(d, vec2(y * .8, 2.));
  float b = atan(p.x, p.y); vec3 k = p; k.xy = pol(k.xy, 8.); d = U(d, vec2(ext(abs(length(vec2(k.y - 1.1, k.z)) - .135) - .018, k.x, .03, .01), 3.)); GL += vec3(1., .08, .75) * .0010 / (x * x + .012) + vec3(.05, .6, 1.) * .0010 / (y * y + .012); return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return lamp(vec3(2.4, .35, 1.8)); if (i == 2) return lamp(vec3(.3, 1.5, 2.4)); return M(vec3(.12, .12, .17), .22, .9); }`,
camera: `
vec2 map(vec3 p) {
  float r = length(p.xy), a = atan(p.x, p.y); vec2 d = vec2(ext(abs(r - 1.2) - .19, p.z + .04, .16, .03) , 1.); float kn = .012 * smoothstep(-.2, .2, sin(a * 84.)) ; d = U(d, vec2((ext(abs(r - 1.3) - .06 - kn, p.z + .02, .19, .02)) * .8, 2.)); d = U(d, vec2(ext(abs(r - 1.115) - .028, p.z - .12, .03, .012), 3.)); d = U(d, vec2(ext(abs(r - 1.015) - .022, p.z - .08, .05, .012), 4.));
  vec3 q = p; q.xy = rot(.25 * wv(1., 0.)) * q.xy; vec3 t = q; t.xy = pol(t.xy, 40.); float tid = pid(q.xy, 40.); float L = mod(tid, 5.) < .5 ? .036 : .018; d = U(d, vec2(box(t - vec3(0, 1.205, .125), vec3(.006, L, .004), .002), mod(tid, 10.) < .5 ? 5. : 6.));
  vec3 b = p - vec3(.95, .95, .06); b.xy = rot(-PI / 4.) * b.xy; d = U(d, vec2(box(b, vec3(.13, .075, .1), .03), 1.)); d = U(d, vec2(ext(length(b.xy) - .042, b.z - .1, .025, .015), 7.)); return d;
}
Mat mat(int i, vec3 p) { if (i == 1) return M(vec3(.035, .035, .045), .32, .6); if (i == 2) return M(vec3(.03), .5, .2); if (i == 3) return M(vec3(.8, .02, .03), .25, .4); if (i == 4) return silver(); if (i == 5) return lamp(vec3(1., .35, .05)); if (i == 6) return lamp(vec3(.75)); return lamp(vec3(2.4, .06, .05) * (.35 + .75 * step(0., wv(1., .25)))); }`,
rainbow: CLOUD + `
vec2 map(vec3 p) {
  float r = length(p.xy - vec2(0, -.08)), a = atan(p.x, p.y + .08); vec2 d = vec2(ring(p, .03), 9.); float ka = clamp(abs(a), 0., 1.62); vec2 dir = vec2(sin(ka), cos(ka)); vec2 q = vec2(abs(p.x), p.y + .08); float s = 9.; float id = 0.;
  for (int i = 0; i < 6; i++) { float R = 1.1 + float(i) * .078; float e = length(vec3(q - dir * R, p.z + .02)) - .047; if (e < s) { s = e; id = float(i); } } d = U(d, vec2(s, 1. + id));
  d = U(d, vec2(cloud(p - vec3(-1.16, -.36 + .02 * wv(1., 0.), .14), .54), 8.)); vec3 c = p - vec3(1.16, -.36 + .02 * wv(1., .4), .14); c.x = -c.x; d = U(d, vec2(cloud(c, .54), 8.)); d = U(d, vec2(cloud(p - vec3(.02, -1.12 + .02 * wv(1., .7), .16), .38), 8.));
  vec3 z = p - vec3(.62, .82 + .03 * wv(1., .2), .24); z.xz = rot(.5 * wv(1., 0.)) * z.xz; d = U(d, vec2(star(z, .15), 9.)); return d;
}
Mat mat(int i, vec3 p) { if (i == 8) return soft(vec3(.9, .93, 1.), .9); if (i == 9) return gold(); vec3 c = i == 6 ? vec3(.95, .05, .1) : i == 5 ? vec3(1., .3, .02) : i == 4 ? vec3(1., .7, .04) : i == 3 ? vec3(.08, .72, .2) : i == 2 ? vec3(.02, .4, .98) : vec3(.42, .12, .9); Mat m = gloss(c); m.r = .25; m.s = .5; return m; }`,
};
