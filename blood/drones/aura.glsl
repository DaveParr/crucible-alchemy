#version 300 es
// The aura and the thrust, round a drone that view.blood has already drawn. Everything else is left see-through.
// Lengths are in picture heights, from the top left. blood/build.sh puts this in web/models.js.
precision highp float;
uniform sampler2D body, glow, depth;
uniform vec2 size, mid;
uniform float T, unit, tilt, deep;
// Which aura it has, and what drives it: fire, air, water or earth from 1, or 0 for none
uniform int element, push, jets;
uniform vec4 jet[4];
// How wide each is, and its depth at each end
uniform vec3 jetr[4];
uniform vec3 mark;
out vec4 o;

float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float rough(vec2 p) { return noise(p) * .6 + noise(p * 2.1 + 7.) * .28 + noise(p * 4.3 + 3.) * .12; }
// A crisp edge, one pixel soft
float cut(float a, float x) { float w = max(fwidth(x), .0001); return smoothstep(a - w, a + w, x); }
vec3 around(vec2 p) { return texture(glow, vec2(p.x * size.y / size.x, p.y)).rgb; }
// Colours are kept multiplied by how solid they are
void put(inout vec4 c, vec3 ink, float a) { a = clamp(a, 0., 1.); c = vec4(ink * a, a) + c * (1. - a); }

// Specks on a drifting grid: x is how far from the middle of the nearest, y its own random number
vec2 specks(vec2 p, float cells) {
  vec2 q = p * cells, i = floor(q); float r = hash(i + 11.);
  vec2 at = .5 + .28 * vec2(sin(T * 1.7 + r * 40.), cos(T * 1.1 + r * 70.));
  return vec2(length(fract(q) - at), r);
}

// Its colour, and in z how far away it is there
vec4 thrust(int i, vec2 p, out float z) {
  vec2 a = jet[i].xy, d = jet[i].zw - a; float r = jetr[i].x, l = length(d), t = clamp(dot(p - a, d) / (l * l + 1e-5), 0., 1.);
  vec2 off = p - a - d * t; float s = (d.x * off.y - d.y * off.x) / (l + .001) / r, far = length(off) / r, flat_ = max(.16, abs(sin(tilt)));
  float id = float(i) * 5., sunk = max(.2, cos(tilt)) / flat_ * deep;
  // Coming towards you, its rounded start stands clear of the throat
  z = mix(jetr[i].y, jetr[i].z, t) - max(0., jetr[i].y - jetr[i].z) * .25;
  // Seen end on there is no telling along from across
  t = mix(.35, t, smoothstep(.2, 1.5, l / r));
  // Narrow in the throat, and as wide as the mouth once out
  float open = mix(.55, 1., smoothstep(0., .22, t));
  if (push == 1) {
    float w = open * mix(1., .2, t) * (.72 + .55 * noise(vec2(s * 1.8 + id, t * 3.5 - T * 7.))), k = 1. - far / w;
    k -= t * .18;
    vec3 c = mix(vec3(.70, .16, .07), vec3(.95, .42, .12), cut(.24, k)); c = mix(c, vec3(1., .80, .38), cut(.46, k)); c = mix(c, vec3(1., .97, .82), cut(.68, k));
    return vec4(c, cut(.02, k));
  }
  if (push == 3) {
    float w = open * .62 + .22 * t + .12 * noise(vec2(id, t * 5. - T * 6.)), k = 1. - far / w, run = noise(vec2(s * 3.4 + id, t * 2.6 - T * 5.));
    vec3 c = mix(vec3(.20, .50, .66), vec3(.48, .76, .86), cut(.5, run)); c = mix(c, vec3(.95, .98, .97), max(cut(.72, run), 1. - cut(.2, k)));
    vec4 v = vec4(c, cut(.0, k) * .92);
    // Where it lands
    float e = length((p - jet[i].zw) / vec2(1., flat_)) / r, wave = fract(e * .8 - T * 1.3), fade = 1. - smoothstep(.8, 3.4, e);
    float ring = cut(.72 - fade * .2, wave) * fade * cut(.35, noise(vec2(atan(p.y - jet[i].w, p.x - jet[i].z) * 3. + id, T * 2.)) + fade * .25);
    if (v.a > .01) return v;
    z = jetr[i].z - (p.y - jet[i].w) * sunk;
    return vec4(vec3(.95, .98, .97), ring * .9);
  }
  if (push == 4) {
    vec4 v = vec4(mix(mark, vec3(1.), .25), 0.);
    for (int k = 0; k < 4; k++) {
      float n = fract(float(k) / 4. + T * .32), wide = 1.05 + .35 * n;
      float e = length((p - a - d * n) / vec2(1., flat_)) / r / wide;
      float a4 = (1. - smoothstep(.0, .035, abs(e - 1.) - .035 * (1.5 - n))) * sin(n * 3.14159);
      // The near half of a ring passes in front, and the far half behind
      if (a4 > v.a) { v.a = a4; z = mix(jetr[i].y, jetr[i].z, n) - (p.y - a.y - d.y * n) * sunk; }
    }
    // Grit dragged upwards inside it
    vec2 g = specks(vec2(p.x + id, p.y + T * .12), 46.);
    if (far < 1.1 && g.y > .55 && g.x < .17) v = vec4(.70, .57, .40, sin(clamp(t, 0., 1.) * 3.14159) > .3 ? 1. : 0.);
    return v;
  }
  return vec4(0);
}

// One gust: a broken line round the drone. front picks the half that passes before it.
float gust(vec2 p, float y, float wide, float k, bool front) {
  float x = (p.x - mid.x) / (wide * unit); if (abs(x) > 1.) return 0.;
  float turn = asin(x), deep = sqrt(1. - x * x), sq = max(.13, abs(sin(tilt)));
  float at = mid.y + y * unit + (front ? 1. : -1.) * deep * wide * unit * sq + sin(turn * 2. + k * 3. + T) * .012;
  float along = (front ? turn : 3.14159 - turn) * 1.1 + T * (1.5 + k * .23) + k * 2.1, dash = noise(vec2(along * 1.25, k * 9.));
  float thick = .0065 * smoothstep(.42, .72, dash) * (front ? 1.25 : .8) * (.35 + .65 * deep);
  return thick < .0008 ? 0. : 1. - smoothstep(thick, thick + 1.6 / size.y, abs(p.y - at));
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), p = px / size.y; vec3 g = around(p); vec4 c = vec4(0);
  if (element > 0) {
    if (element == 1) {
      // Fire licks upward: look for drone below, further down the higher the flame
      float n = rough(vec2(p.x * 11., p.y * 6. + T * 1.7)), m = noise(vec2(p.x * 26., p.y * 12. + T * 3.1));
      vec2 q = p + vec2((n - .5) * .05, .02 + .11 * n);
      float heat = max(around(q).g, g.g * .72) * (.62 + .62 * n) + (m - .5) * .13;
      put(c, vec3(.60, .20, .11), cut(.26, heat) * .55); put(c, vec3(.86, .33, .12), cut(.39, heat) * .8); put(c, vec3(.98, .68, .25), cut(.52, heat));
      vec2 e = specks(vec2(p.x + sin(p.y * 9. + T) * .02, p.y + T * .16), 15.);
      put(c, vec3(.90, .30, .10), (e.y > .60 && e.x < .075 * smoothstep(.05, .3, around(p + vec2(0, .12)).g + g.g)) ? 1. : 0.);
    } else if (element == 2) {
      // Thin air, torn into streaks
      float s = noise(vec2(p.x * 4. - T * .9, p.y * 46.)) * smoothstep(.03, .4, g.g);
      put(c, vec3(.96, .97, .94), cut(.47, s) * .55);
      for (int k = 0; k < 6; k++) { float f = float(k); put(c, vec3(1., .99, .94), gust(p, -2.2 + f * .85, 1.75 + .35 * sin(f * 2.3), f, false)); }
    } else if (element == 3) {
      // A skin of water that hangs round it
      float w = g.g + .045 * sin(p.x * 34. + T * 1.7) * sin(p.y * 27. - T * 1.3) + (rough(p * 9. + vec2(0, T * .35)) - .5) * .13, edge = .20;
      float web = abs(noise(p * 17. + vec2(T * .5, -T * .3)) - noise(p * 17. + vec2(-T * .4, T * .45) + 40.));
      put(c, vec3(.36, .66, .74), cut(edge, w) * .6); put(c, vec3(.80, .93, .92), cut(edge, w) * (1. - cut(.045, web)) * .75);
      put(c, vec3(.93, .98, .96), cut(edge, w) * (1. - cut(edge + .035, w)));
      vec2 b = specks(vec2(p.x + sin(p.y * 20. + T * 2.) * .006, p.y + T * .07), 13.); float r = .06 + .13 * fract(b.y * 9.);
      if (b.y > .5 && g.g > .06) put(c, vec3(.95, .99, .98), (1. - smoothstep(.02, .045, abs(b.x - r))));
    } else if (element == 4) {
      // The pull, drawn like the lines on a map
      float l = g.g + (rough(p * 4. + T * .05) - .5) * .10, n = l * 8. - T * .28, line = abs(fract(n) - .5) / max(fwidth(n), .0001);
      put(c, vec3(.62, .74, .42), (1. - smoothstep(.9, 1.9, line)) * smoothstep(.04, .2, l) * .85);
      vec2 e = specks(vec2(p.x, p.y + T * .035), 17.);
      put(c, vec3(.70, .57, .40), (e.y > .55 && e.x < .11 * smoothstep(.05, .3, g.g)) ? 1. : 0.);
    }
  }
  // Fire bends the picture a little
  vec2 bend = element == 1 ? vec2(rough(p * 24. + vec2(0, T * 3.)) - .5, 0) * .0045 : vec2(0);
  vec2 at = vec2((p.x + bend.x) * size.y / size.x, p.y), dot_ = 1. / size; vec4 d = texture(body, at); put(c, d.rgb, d.a);
  // An ink line belongs to the nearer thing beside it
  float solid = texture(depth, at).r;
  if (d.a > .99 && distance(d.rgb, vec3(16, 14, 13) / 255.) < .003) for (int k = 0; k < 4; k++) solid = min(solid, texture(depth, at + dot_ * vec2[4](vec2(1, 0), vec2(-1, 0), vec2(0, 1), vec2(0, -1))[k]).r);
  for (int i = 0; i < jets; i++) { float z; vec4 v = thrust(i, p, z); if (z < solid) put(c, v.rgb, v.a); }
  if (element == 3) { float web = abs(noise(p * 13. + vec2(T * .5, -T * .3)) - noise(p * 13. + vec2(-T * .4, T * .45) + 40.)); put(c, vec3(.72, .93, .95), (1. - cut(.035, web)) * step(solid, .9999) * .32); }
  if (element == 2) for (int k = 0; k < 6; k++) { float f = float(k); put(c, vec3(1., .99, .94), gust(p, -2.2 + f * .85, 1.75 + .35 * sin(f * 2.3), f, true)); }
  // The lit core spills over its surroundings, breathing
  c.rgb += (mark * .8 + .1) * g.b * (.5 + .12 * sin(T * 2.4));
  o = vec4(c.rgb, max(c.a, min(1., max(c.r, max(c.g, c.b)))));
}
