// Shapes shared by the picture frames and the card corners.
export const ROSE = `vec2 rose(vec3 p, float s) { p /= s; float r = length(p.xy), a = atan(p.x, p.y); if (length(p) > 1.5) return vec2((length(p) - 1.2) * s, 1.); float sp = a / TAU + log(r + .08) * 1.15; float f = fract(sp * 2.), w = .07 * smoothstep(.0, .25, f) * (1. - f) * smoothstep(.05, .5, r); float lob = .06 * sin(a * 5. + r * 9.) * smoothstep(.5, 1., r);
  float d = ell(p, vec3(1. + lob, 1. + lob, .72)) - w * 1.6 + .05 * smoothstep(.1, 0., f) * smoothstep(.1, .3, r); return vec2(d * .5 * s, 1.); }
`;
export const CRYSTAL = `float cry(vec3 p, float r, float h) { p.xz = pol(rot(.3) * p.xz, 6.); float tip = dot(vec2(p.z, p.y - h), normalize(vec2(2.6, 1.))) - r * .3; return max(max(p.z - r * (.75 + .3 * clamp(p.y / h, 0., 1.)), tip), -p.y - .12); }
`;
export const BOLT = `float blt(vec3 p, float s) { p /= s; vec2 q = p.xy; float d = max(max(dot(q - vec2(.13, .98), normalize(vec2(.95, -.42))), -(q.y + .02)), -dot(q - vec2(-.42, -.02), normalize(vec2(.88, -.48)))); d = max(d, q.y - .98); float e = max(max(dot(q - vec2(.42, .16), normalize(vec2(.9, -.52))), q.y - .16), -dot(q - vec2(-.3, -1.), normalize(vec2(.97, -.27)))); d = min(d, e); return ext(d, p.z, .13, .06) * s; }
`;
export const BUTTERFLY = `vec2 bfly(vec3 p, float s, float ph, float id) { p /= s; float b = length(p) - 1.3; if (b > .3) return vec2(b * s, id); vec2 d = vec2(cap(p, vec3(0, -.32, 0), vec3(0, .26, 0), .055), 9.); vec3 q = vec3(abs(p.x), p.yz); d = U(d, vec2(bez(q, vec3(.02, .28, .02), vec3(.06, .5, .06), vec3(.2, .6, .1)).x - .014, 9.));
  q.xz = rot(-.55 - .5 * wv(3., ph)) * q.xz; vec2 u = rot(-.85) * (q.xy - vec2(.03, .08)); float w = max(length((u - vec2(0, .5)) * vec2(1.35, 1.)) - .52, -.05 - q.x); vec2 l = rot(-2.2) * (q.xy - vec2(.03, .0)); w = min(w, length((l - vec2(0, .34)) * vec2(1.25, 1.)) - .36); float t = ext(w, q.z, .022, .018); d = U(d, vec2(t * .7, id)); d.x *= s; return d; }
`;
