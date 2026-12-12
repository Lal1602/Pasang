/**
 * One fullscreen pass that draws the whole sea: sky with sun and a correctly
 * phased moon, the sea surface seen from the shore (with the refracted
 * headline), and the water column seen from inside (light shafts, caustics,
 * depth tint). Uniform branches keep each mode paying only for what it shows.
 * GLSL ES 1.00 so it runs on WebGL1 as well.
 */

export const vertex = /* glsl */ `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

export const fragment = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform vec2 uViewport;     // CSS px
uniform float uTime;
uniform float uWater;       // waterline, CSS px from top
uniform float uDive;        // 0 surface view … 1 underwater view
uniform float uDepth;       // 0 shallow … 1 abyss
uniform float uCaustics;
uniform float uShafts;
uniform float uDaylight;
uniform vec3 uSkyTop;
uniform vec3 uSkyHor;
uniform vec3 uWaterFar;
uniform vec3 uWaterNear;
uniform vec3 uDeep;
uniform vec3 uAbyss;
uniform vec3 uInk;
uniform vec3 uSun;          // x, y (px), visibility
uniform vec4 uMoon;         // x, y (px), visibility, phase
uniform sampler2D uText;
uniform float uTextOn;
uniform float uScroll;      // scroll px
uniform vec4 uRipples[8];   // x, y (px), start time, strength

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// Three octaves: enough for soft clouds, at three quarters of the cost.
float fbm3(vec2 p) {
  return noise(p) * 0.5 + noise(p * 2.03 + vec2(1.7, 9.2)) * 0.25 + noise(p * 4.12 + vec2(5.1, 3.3)) * 0.125 + 0.0625;
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

// Organic liquid caustic interference: layered domain-warped wave ripples
// that focus light into curving aquatic ribbons instead of hard polygonal Voronoi nets.
float caustic(vec2 p, float t) {
  vec2 uv = p * 1.15;
  float v = 0.0;
  vec2 q = uv;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    q += vec2(
      cos(q.y * 1.45 + t * (0.42 + fi * 0.14) + fi * 2.1),
      sin(q.x * 1.38 - t * (0.36 + fi * 0.12) + fi * 1.7)
    ) * 0.58;
    float wave = abs(sin(q.x + cos(q.y * 1.15 + t * 0.25)) + cos(q.y + sin(q.x * 1.1 - t * 0.2)));
    v += 1.0 / (0.18 + wave * 2.4);
  }
  v /= 3.0;
  return pow(clamp((v - 0.52) * 0.92, 0.0, 1.0), 2.15);
}

// Expanding rings from taps/flicks, returned as a 2D displacement in px.
vec2 ripples(vec2 p, float squash) {
  vec2 acc = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    vec4 r = uRipples[i];
    float age = uTime - r.z;
    if (age < 0.0 || age > 3.2) continue;
    vec2 d = p - r.xy;
    d.y *= squash;
    float dist = length(d) + 0.0001;
    float band = dist - age * 210.0;
    float env = exp(-band * band / 1600.0) * (1.0 - age / 3.2) * r.w;
    acc += (d / dist) * sin(band * 0.085) * env * 9.0;
  }
  return acc;
}

void main() {
  vec2 p = vec2(vUv.x * uViewport.x, (1.0 - vUv.y) * uViewport.y);
  float W = uViewport.x;
  float H = uViewport.y;
  float t = uTime;

  // A calm horizon: tiny swell so the seam with the DOM headline stays hidden by the foam line.
  float swell = (noise(vec2(p.x * 0.006 + t * 0.12, t * 0.2)) - 0.5) * 3.2 + sin(p.x * 0.011 + t * 1.1) * 1.2;
  float wl = uWater + swell * (1.0 + uDive * 3.0);

  // ---------- sky ----------
  float skyT = clamp((wl - p.y) / max(wl, 1.0), 0.0, 1.0);
  vec3 col = mix(uSkyHor, uSkyTop, pow(skyT, 0.75));

  if (p.y < wl) {
    // Clouds by day: stretched, domain-warped fbm drifting slowly, lit with the horizon colour.
    if (uDaylight > 0.02) {
      vec2 cq = vec2(p.x * 0.0016 + t * 0.004, p.y * 0.0055 - t * 0.001);
      cq.x += sin(cq.y * 2.6 + t * 0.03) * 0.35;
      float cl = fbm3(cq);
      cl = smoothstep(0.4, 0.68, cl) * smoothstep(0.06, 0.4, skyT) * (1.0 - smoothstep(0.85, 1.0, skyT));
      vec3 cloud = mix(uSkyHor, vec3(1.0, 0.99, 0.97), 0.7);
      col = mix(col, cloud, cl * 0.72 * uDaylight);
    }
    // Stars by night, each on its own twinkle; every few seconds one falls.
    float night = 1.0 - uDaylight;
    if (night > 0.02) {
      vec2 cell = floor(p / 3.0);
      float hs = hash(cell);
      float disc = 1.0 - smoothstep(0.15, 0.5, length(fract(p / 3.0) - 0.5));
      float tw = 0.55 + 0.45 * sin(t * (0.8 + hs * 2.4) + hs * 60.0);
      float star = step(0.9968, hs) * disc * tw * (0.35 + 0.65 * fract(hs * 37.0)) * smoothstep(0.06, 0.45, skyT);
      vec2 bigCell = floor(p / 9.0);
      float hb = hash(bigCell + 17.0);
      float bigDisc = 1.0 - smoothstep(0.05, 0.22, length(fract(p / 9.0) - 0.5));
      star += step(0.9988, hb) * bigDisc * (0.7 + 0.3 * sin(t * 1.3 + hb * 90.0)) * 1.4 * smoothstep(0.1, 0.5, skyT);
      col += vec3(0.92, 0.94, 0.98) * star * night;
      float cyc = floor(t / 7.0);
      float ph = fract(t / 7.0);
      if (ph < 0.14) {
        vec2 start = vec2((0.35 + 0.65 * hash(vec2(cyc, 3.1))) * W, hash(vec2(cyc, 7.7)) * wl * 0.5);
        vec2 dir = normalize(vec2(-1.0, 0.42));
        vec2 head = start + dir * (ph / 0.14) * W * 0.3;
        vec2 d = p - head;
        float along = -dot(d, dir);
        float across = abs(d.x * dir.y - d.y * dir.x);
        float trail = step(0.0, along) * exp(-along / 80.0) * (1.0 - smoothstep(0.0, 1.4, across));
        col += vec3(0.95, 0.96, 1.0) * trail * night * 0.7 * sin(ph / 0.14 * 3.14159);
      }
    }
  }
  float unit = min(W, H);
  float sunR = unit * 0.055;
  float sd = length(p - uSun.xy);
  col += uSun.z * vec3(0.95, 0.72, 0.42) * 0.16 * exp(-sd / (sunR * 3.5));
  col = mix(col, vec3(0.98, 0.87, 0.6), uSun.z * (1.0 - smoothstep(sunR - 1.5, sunR + 1.5, sd)));

  vec2 mp = (p - uMoon.xy) / (sunR * 0.82);
  float md = length(mp);
  col += uMoon.z * vec3(0.75, 0.82, 0.88) * 0.05 * exp(-md * 0.9);
  if (md < 1.0 && uMoon.z > 0.0) {
    vec3 N = vec3(mp.x, -mp.y, sqrt(1.0 - md * md));
    float ph = uMoon.w * 6.2831853;
    vec3 L = vec3(sin(ph), 0.0, -cos(ph));
    float lit = smoothstep(-0.04, 0.08, dot(N, L));
    vec3 moonCol = mix(col * 0.92 + 0.02, vec3(0.94, 0.91, 0.84), lit);
    col = mix(col, moonCol, uMoon.z * (1.0 - smoothstep(0.96, 1.0, md)));
  }

  if (p.y > wl) {
    vec3 surface = vec3(0.0);
    vec3 under = vec3(0.0);

    // ---------- sea surface, seen from the shore ----------
    if (uDive < 1.0) {
      float dT = clamp((p.y - wl) / max(H - wl, 1.0), 0.0, 1.0);
      float z = 1.0 / (dT + 0.06);
      vec2 wuv = vec2((p.x - W * 0.5) / W * z, z);
      vec2 rip = ripples(p, 2.4);
      float n1 = fbm(wuv * vec2(2.0, 1.2) + vec2(t * 0.06, -t * 0.22) + rip * 0.004);
      float n2 = fbm(wuv * vec2(5.0, 2.8) + vec2(-t * 0.1, -t * 0.36) + rip * 0.01);

      vec3 water = mix(uWaterFar, uWaterNear, smoothstep(0.0, 1.0, dT));
      water = mix(water, uSkyHor, (1.0 - smoothstep(0.0, 0.3, dT)) * 0.32);
      water += ((n1 - 0.5) * 0.2 + (n2 - 0.5) * 0.12) * (0.35 + 0.65 * uDaylight);
      water += (rip.x * 0.002 + rip.y * 0.006);

      float gx = mix(uMoon.x, uSun.x, step(0.35, uDaylight));
      float gvis = max(uSun.z * uDaylight, uMoon.z * (1.0 - uDaylight) * 0.55);
      float lane = exp(-pow((p.x - gx) / (50.0 + dT * 240.0), 2.0));
      water += vec3(1.0, 0.93, 0.8) * smoothstep(0.58, 0.74, n2) * lane * gvis * 0.32;

      if (uTextOn > 0.0) {
        vec2 disp = vec2((n1 - 0.5) * 30.0 + sin(p.y * 0.055 + t * 1.6) * 4.0, (n2 - 0.5) * 10.0) * (0.55 + dT) + rip * 1.4;
        vec2 tuv = (p + vec2(0.0, uScroll) + disp) / uViewport;
        float a = texture2D(uText, tuv).a;
        water = mix(water, mix(uInk, water, 0.5), a * 0.72 * uTextOn * (1.0 - dT * 0.7));
      }
      surface = water;
    }

    // ---------- the water column, seen from inside ----------
    if (uDive > 0.0) {
      float yN = p.y / H;
      float d = uDepth;
      float day = 0.35 + 0.65 * uDaylight;
      vec3 shallow = mix(uWaterFar, vec3(0.38, 0.68, 0.68), 0.52) * day;
      vec3 top = mix(shallow, uDeep, smoothstep(0.0, 0.55, d));
      top = mix(top, uAbyss, smoothstep(0.5, 1.0, d));
      vec3 bottom = mix(uDeep * (0.48 + 0.44 * uDaylight), uAbyss, smoothstep(0.1, 0.75, d));
      under = mix(top, bottom, smoothstep(0.0, 1.0, pow(yN, 0.9) * 0.9 + d * 0.28));

      // Snell's window: luminous turquoise-ivory canopy glow looking up toward the surface.
      float surfDist = max(p.y - wl, 0.0);
      float canopy = exp(-surfDist / (H * (0.42 - 0.26 * d)));
      float snellX = exp(-pow((p.x / W - 0.46) * 1.55, 2.0));
      float surfRipple = 0.88 + 0.12 * sin(p.x * 0.014 + t * 0.9 + noise(vec2(p.x * 0.008, t * 0.25)) * 3.0);
      under += mix(vec3(0.1, 0.2, 0.2), vec3(0.28, 0.42, 0.39), snellX) * canopy * surfRipple * (1.0 - d) * day * 0.68;

      vec2 rip = ripples(p, 1.0);
      if (uShafts > 0.0) {
        // Perspective volumetric god-rays fanning down from the sunlit surface.
        vec2 origin = vec2(W * 0.42, -H * 0.26);
        vec2 rel = p - origin;
        float fan = rel.x / max(rel.y, 1.0);
        float broad = pow(fbm3(vec2(fan * 4.4 + t * 0.035, t * 0.055)), 2.2);
        float fine = pow(0.5 + 0.5 * sin(fan * 18.0 + fbm3(vec2(fan * 3.0, t * 0.09)) * 4.5 - t * 0.22), 3.0);
        float rays = (broad * 1.15 + fine * 0.42) * pow(1.0 - clamp(yN, 0.0, 1.0), 1.15);
        vec3 rayCol = mix(vec3(0.64, 0.88, 0.84), vec3(0.95, 0.96, 0.86), 0.35 * uDaylight);
        under += rayCol * rays * uShafts * 0.24 * day;
      }
      if (uCaustics > 0.0) {
        // Flowing liquid caustics with subtle warm-aqua dispersion, strongest near the surface.
        vec2 cp = p / (min(W, H) * 0.22) + rip * 0.008;
        float c1 = caustic(cp, t * 0.85);
        float c2 = caustic(cp * 1.38 + vec2(3.2, -1.9), t * 0.65 + 1.4);
        float cMix = c1 * 0.72 + c2 * 0.38;
        float depthFade = exp(-yN * 1.45) * (0.45 + 0.55 * snellX);
        vec3 caustCol = mix(vec3(0.68, 0.92, 0.89), vec3(0.98, 0.96, 0.86), smoothstep(0.35, 0.95, c1));
        under += caustCol * cMix * uCaustics * 0.22 * day * depthFade;
      }
      under += (rip.x + rip.y) * 0.003 * (1.0 - d);
    }

    col = mix(surface, under, uDive);
  }

  // Foam: a thin cream line where water meets air.
  float line = 1.0 - smoothstep(0.0, 2.4, abs(p.y - wl));
  col = mix(col, vec3(0.97, 0.95, 0.9), line * 0.75 * step(0.0, wl) * step(wl, H));

  vec2 q = vUv - 0.5;
  col *= 1.0 - dot(q, q) * 0.28;
  gl_FragColor = vec4(col, 1.0);
}
`;
