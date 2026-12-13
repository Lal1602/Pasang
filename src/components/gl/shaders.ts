/**
 * Fullscreen maritime WebGL pass:
 *  - Sky with atmospheric scattering, 3-tier starfield, subtle Milky Way,
 *    shooting stars, lunar maria & phase shading, and 3D-relit painterly
 *    volumetric clouds + wind-swept mist textures.
 *  - Sculptural sea surface with multi-wave normals, Schlick Fresnel cloud/sky
 *    reflection, sparkling specular moonpath/sunpath, refracted hero headline,
 *    and interactive ripples with nocturnal bioluminescence (Noctiluca).
 *  - Underwater column for the dive section (Snell's window, volumetric shafts,
 *    liquid caustics, abyssal depth tint).
 * GLSL ES 1.00 for universal WebGL1 & WebGL2 compatibility.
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

uniform vec2 uViewport;      // CSS px
uniform float uTime;
uniform float uWater;        // waterline, CSS px from top
uniform float uDive;         // 0 surface view … 1 underwater view
uniform float uDepth;        // 0 shallow … 1 abyss
uniform float uCaustics;
uniform float uShafts;
uniform float uDaylight;     // 0 night … 1 day
uniform float uTwilight;     // 0 … 1 golden-hour peak
uniform float uAtmosphere;   // 0 … 1 entrance bloom
uniform vec2 uParallax;      // -1 … +1 smoothed cursor parallax
uniform float uWindDrift;    // cumulative horizontal cloud drift
uniform float uWindGust;     // 0 … 1 decaying wind energy
uniform vec3 uSkyTop;
uniform vec3 uSkyHor;
uniform vec3 uWaterFar;
uniform vec3 uWaterNear;
uniform vec3 uDeep;
uniform vec3 uAbyss;
uniform vec3 uInk;
uniform vec3 uSun;           // x, y (px), visibility
uniform vec4 uMoon;          // x, y (px), visibility, phase
uniform sampler2D uText;
uniform float uTextOn;
uniform sampler2D uCloudTex;
uniform sampler2D uMistTex;
uniform float uCloudReady;   // 0 … 1 smooth fade-in once textures upload
uniform float uScroll;       // scroll px
uniform vec4 uRipples[12];   // x, y (px), start time, strength

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm3(vec2 p) {
  return noise(p) * 0.5
       + noise(p * 2.03 + vec2(1.7, 9.2)) * 0.25
       + noise(p * 4.12 + vec2(5.1, 3.3)) * 0.125
       + 0.0625;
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

// Seamless horizontal cloud texture sampler with soft top fade and full horizon anchoring.
float sampleCloudBank(sampler2D tex, vec2 uv, float featherX) {
  float ux = fract(uv.x);
  float edgeX = mix(1.0, smoothstep(0.0, 0.14, ux) * smoothstep(1.0, 0.86, ux), featherX);
  float edgeY = smoothstep(0.0, 0.06, uv.y) * smoothstep(1.0, 0.96, uv.y);
  vec2 clamped = vec2(clamp(uv.x, 0.0, 1.0), clamp(uv.y, 0.0, 1.0));
  if (featherX > 0.5) clamped.x = ux;
  return texture2D(tex, clamped).r * edgeX * edgeY;
}

// Dual-bank drifting volumetric cloud field: primary dramatic full-bleed framing bank
// anchored to the ocean horizon + gently gliding secondary parallax bank.
float sampleVolumetricClouds(vec2 skyUv, float drift, vec2 par) {
  // Remap Y so the lush lower cloud base kisses the horizon (wl) without any dark bottom gap.
  float cy = skyUv.y * 0.87 + 0.04;
  // Primary framing bank slightly zoomed horizontally so left & right towers fill the viewport edges.
  vec2 uvA = vec2(
    skyUv.x * 0.86 + 0.07 + sin(drift * 0.4) * 0.028 - par.x * 0.026,
    cy - par.y * 0.018
  );
  // Secondary offset bank gliding continuously with wind so clouds visibly drift & evolve.
  vec2 uvB = vec2(
    skyUv.x * 0.96 + 0.45 - drift * 0.085 - par.x * 0.018,
    (skyUv.y * 0.92 + 0.05) - par.y * 0.012
  );
  float a = sampleCloudBank(uCloudTex, uvA, 0.0);
  float b = sampleCloudBank(uCloudTex, uvB, 1.0) * 0.54;
  return clamp(max(a, b) + min(a, b) * 0.24, 0.0, 1.0);
}

// High-altitude windswept stratocumulus & marine mist wisps.
float sampleMistClouds(vec2 skyUv, float drift, vec2 par) {
  vec2 uv1 = vec2(skyUv.x * 1.10 - drift * 0.15 - par.x * 0.042, skyUv.y * 1.08 - par.y * 0.022);
  vec2 uv2 = vec2(skyUv.x * 1.32 + 0.52 - drift * 0.24 - par.x * 0.030, skyUv.y * 1.18 - 0.06 - par.y * 0.016);
  float m1 = sampleCloudBank(uMistTex, uv1, 1.0);
  float m2 = sampleCloudBank(uMistTex, uv2, 1.0) * 0.65;
  return clamp(m1 * 0.82 + m2 * 0.64, 0.0, 1.0);
}

// Organic liquid caustic interference for the underwater dive zone.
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

// Multi-directional wave heightfield for perspective ocean normals & reflections.
float waveHeight(vec2 wuv, float t, float windDrift, float chop) {
  float h = 0.0;
  // Long rolling ocean swell
  h += sin(wuv.y * 2.2 - t * 1.15 + sin(wuv.x * 0.85 + t * 0.35) * 0.8) * 0.34;
  // Cross swell driven gently by trade wind
  h += sin(wuv.x * 1.9 + wuv.y * 1.55 - t * 0.95 - windDrift * 1.4) * 0.19 * chop;
  // Mid-scale organic FBM wave ridges
  h += (fbm3(wuv * vec2(1.8, 1.15) + vec2(t * 0.08 - windDrift * 0.45, -t * 0.26)) - 0.5) * 0.58 * chop;
  // Fine capillary shimmer
  h += (noise(wuv * vec2(6.5, 3.8) + vec2(-t * 0.18 - windDrift * 0.9, -t * 0.52)) - 0.5) * 0.22 * chop;
  return h;
}

// Expanding rings from taps/flicks, returned as (dx, dy, glowEnergy).
vec3 ripples(vec2 p, float squash) {
  vec2 acc = vec2(0.0);
  float glow = 0.0;
  for (int i = 0; i < 12; i++) {
    vec4 r = uRipples[i];
    float age = uTime - r.z;
    if (age < 0.0 || age > 3.6) continue;
    vec2 d = p - r.xy;
    d.y *= squash;
    float dist = length(d) + 0.0001;
    float speed = 185.0 + r.w * 40.0;
    float band = dist - age * speed;
    float env = exp(-band * band / 1500.0) * (1.0 - age / 3.6) * r.w;
    float osc = sin(band * 0.09);
    acc += (d / dist) * osc * env * 9.5;
    // Bioluminescent crest excitation peaks both near fresh wake center and expanding wave ring.
    float core = exp(-dist * dist / (2600.0 + age * 2800.0)) * exp(-age * 1.35) * r.w;
    glow += (max(0.0, osc) * env * 0.95 + core * 0.72);
  }
  return vec3(acc, clamp(glow, 0.0, 2.2));
}

void main() {
  vec2 p = vec2(vUv.x * uViewport.x, (1.0 - vUv.y) * uViewport.y);
  float W = uViewport.x;
  float H = uViewport.y;
  float t = uTime;
  float unit = min(W, H);
  float night = 1.0 - uDaylight;
  float chop = 1.0 + uWindGust * 0.55;

  // Living horizon swell: calm enough to lock cleanly with DOM headline, organic in motion.
  float swell = (noise(vec2(p.x * 0.0055 + t * 0.14 - uWindDrift * 0.25, t * 0.22)) - 0.5) * (3.6 + uWindGust * 3.0)
              + sin(p.x * 0.011 + t * 1.15) * (1.25 + uWindGust * 0.85)
              + sin(p.x * 0.023 - t * 1.75) * 0.45;
  float wl = uWater + swell * (1.0 + uDive * 3.0);

  // Active light anchor in screen coordinates for directional cloud & wave lighting.
  vec2 fallbackNightLight = vec2(W * 0.28, max(wl * 0.22, 40.0));
  vec2 moonAnchor = mix(fallbackNightLight, uMoon.xy, smoothstep(0.05, 0.35, uMoon.z));
  vec2 lightPos = mix(moonAnchor, uSun.xy, smoothstep(0.28, 0.62, uDaylight));

  // ---------- sky ----------
  float skyT = clamp((wl - p.y) / max(wl, 1.0), 0.0, 1.0);
  vec3 col = mix(uSkyHor, uSkyTop, pow(skyT, 0.72));

  // Atmospheric directional horizon glow around active sun or moon azimuth.
  float horAzimuth = exp(-pow((p.x - lightPos.x) / (W * 0.46), 2.0));
  float horBand = exp(-skyT * 3.6);
  vec3 nightGlowCol = vec3(0.18, 0.31, 0.48) * 0.34;
  vec3 twiGlowCol = vec3(0.98, 0.56, 0.32) * 0.42;
  vec3 dayGlowCol = vec3(0.98, 0.92, 0.78) * 0.20;
  vec3 horGlow = mix(nightGlowCol, dayGlowCol, uDaylight) + twiGlowCol * uTwilight;
  col += horGlow * horAzimuth * horBand * (0.45 + 0.55 * uAtmosphere);

  if (p.y < wl) {
    // 1. Deep-sky celestial backdrop (stars, faint Milky Way, meteors, sun, moon).
    // Computed first so volumetric clouds naturally pass IN FRONT of stars & partially veil the moon.
    if (night > 0.02) {
      vec2 sp = p + uParallax * vec2(9.0, 5.0);

      // Subtle diagonal Milky Way dust ribbon visible on clear dark nights.
      vec2 mw = vec2(sp.x / max(W, 1.0) - 0.5, (wl - sp.y) / max(wl, 1.0));
      float band = exp(-pow((mw.y - 0.48 - mw.x * 0.45) * 3.4, 2.0));
      float dust = fbm3(mw * vec2(7.5, 11.0) + vec2(2.3, 1.1));
      col += vec3(0.32, 0.44, 0.68) * band * smoothstep(0.34, 0.74, dust) * night * 0.14 * smoothstep(0.08, 0.45, skyT);

      // Tier 1: dense pinpoint star dust
      vec2 cell1 = floor(sp / 3.0);
      float h1 = hash(cell1);
      float d1 = 1.0 - smoothstep(0.12, 0.48, length(fract(sp / 3.0) - 0.5));
      float tw1 = 0.58 + 0.42 * sin(t * (0.8 + h1 * 2.5) + h1 * 64.0);
      float s1 = step(0.9964, h1) * d1 * tw1 * (0.35 + 0.65 * fract(h1 * 37.0));

      // Tier 2: crisp mid-magnitude stars with subtle temperature tint
      vec2 cell2 = floor(sp / 7.5);
      float h2 = hash(cell2 + 19.3);
      float d2 = 1.0 - smoothstep(0.06, 0.30, length(fract(sp / 7.5) - 0.5));
      float tw2 = 0.68 + 0.32 * sin(t * (1.1 + h2 * 1.9) + h2 * 91.0);
      float s2 = step(0.9980, h2) * d2 * tw2 * 1.15;
      vec3 tint2 = mix(vec3(0.78, 0.87, 1.0), vec3(1.0, 0.94, 0.84), fract(h2 * 73.0));

      // Tier 3: rare bright anchor stars with delicate aureole
      vec2 cell3 = floor(sp / 16.0);
      float h3 = hash(cell3 + 41.7);
      vec2 f3 = fract(sp / 16.0) - 0.5;
      float r3 = length(f3);
      float d3 = exp(-r3 * 12.0) * 0.65 + (1.0 - smoothstep(0.03, 0.14, r3));
      float s3 = step(0.9986, h3) * d3 * (0.78 + 0.22 * sin(t * 1.4 + h3 * 120.0)) * 1.4;

      float skyMask = smoothstep(0.08, 0.42, skyT);
      col += (vec3(0.88, 0.92, 0.99) * s1 + tint2 * s2 + vec3(0.96, 0.97, 1.0) * s3) * night * skyMask;

      // Occasional graceful shooting star
      float cyc = floor(t / 6.5);
      float ph = fract(t / 6.5);
      if (ph < 0.13) {
        vec2 start = vec2((0.28 + 0.64 * hash(vec2(cyc, 3.1))) * W, (0.08 + 0.36 * hash(vec2(cyc, 7.7))) * wl);
        vec2 dir = normalize(vec2(-1.0, 0.38));
        vec2 head = start + dir * (ph / 0.13) * W * 0.28;
        vec2 d = p - head;
        float along = -dot(d, dir);
        float across = abs(d.x * dir.y - d.y * dir.x);
        float trail = step(0.0, along) * exp(-along / 88.0) * (1.0 - smoothstep(0.0, 1.5, across));
        float tip = exp(-length(d) / 3.8);
        float envM = sin(ph / 0.13 * 3.14159);
        col += vec3(0.92, 0.96, 1.0) * (trail * 0.78 + tip * 0.9) * night * envM;
      }
    }

    // 2. Luminous Sun & Photorealistic Phased Moon (with subtle lunar maria & atmospheric corona)
    float sunR = unit * 0.052;
    vec2 sunPos = uSun.xy - uParallax * vec2(10.0, 6.0);
    float sd = length(p - sunPos);
    if (uSun.z > 0.005) {
      vec3 sunHaloCol = mix(vec3(0.98, 0.62, 0.34), vec3(1.0, 0.92, 0.74), uDaylight);
      col += uSun.z * sunHaloCol * (0.28 * exp(-sd / (sunR * 5.2)) + 0.22 * exp(-sd / (sunR * 1.9)));
      col = mix(col, vec3(1.0, 0.96, 0.84), uSun.z * (1.0 - smoothstep(sunR - 1.8, sunR + 1.8, sd)));
    }

    vec2 moonPos = uMoon.xy - uParallax * vec2(10.0, 6.0);
    float moonR = sunR * 0.84;
    vec2 mp = (p - moonPos) / moonR;
    float md = length(mp);
    if (uMoon.z > 0.005) {
      // Wide nocturnal silver-blue moonlight aureole & tight atmospheric corona
      col += uMoon.z * vec3(0.42, 0.58, 0.82) * 0.18 * exp(-md * 0.42);
      col += uMoon.z * vec3(0.76, 0.86, 0.98) * 0.24 * exp(-md * 1.35);
      if (md < 1.0) {
        vec3 N = vec3(mp.x, -mp.y, sqrt(max(0.0, 1.0 - md * md)));
        float ph = uMoon.w * 6.2831853;
        vec3 L = vec3(sin(ph), 0.08, -cos(ph));
        float lit = smoothstep(-0.06, 0.11, dot(N, L));
        // Subtle procedural lunar maria (seas & craters)
        float maria = fbm3(mp * 3.4 + vec2(1.4, -0.8));
        vec3 moonLit = mix(vec3(0.84, 0.87, 0.92), vec3(0.98, 0.96, 0.90), smoothstep(0.32, 0.68, maria));
        vec3 moonDark = col * 0.86 + vec3(0.035, 0.055, 0.085); // delicate earthshine
        vec3 moonCol = mix(moonDark, moonLit, lit);
        col = mix(col, moonCol, uMoon.z * (1.0 - smoothstep(0.95, 1.0, md)));
      }
    }

    // 3. Sculptural Volumetric Clouds & High-Altitude Marine Mist (active 24h, 3D-relit!)
    // Map normalized sky coordinates: y=0 at top of sky, y=1 at horizon wl.
    vec2 skyUv = vec2(p.x / max(W, 1.0), clamp(p.y / max(wl, 1.0), 0.0, 1.0));

    float cloudDens = 0.0;
    float mistDens = 0.0;
    float cDx = 0.0;
    float cDy = 0.0;

    if (uCloudReady > 0.02) {
      // Sample painterly volumetric cumulus bank + 2 neighbor taps for directional lighting normals.
      float eps = 0.0085;
      cloudDens = sampleVolumetricClouds(skyUv, uWindDrift, uParallax);
      float cR = sampleVolumetricClouds(skyUv + vec2(eps, 0.0), uWindDrift, uParallax);
      float cU = sampleVolumetricClouds(skyUv - vec2(0.0, eps), uWindDrift, uParallax);
      cDx = cR - cloudDens;
      cDy = cU - cloudDens;
      mistDens = sampleMistClouds(skyUv, uWindDrift, uParallax);
    }

    // Procedural atmospheric cloud floor (also acts as zero-pop fallback before texture finishes loading).
    vec2 cq = vec2(p.x * 0.0014 + uWindDrift * 0.25 + t * 0.004, p.y * 0.0046 - t * 0.0012);
    cq.x += sin(cq.y * 2.4 + t * 0.04) * 0.35;
    float procCl = smoothstep(0.38, 0.72, fbm3(cq)) * smoothstep(0.04, 0.42, skyT) * (1.0 - smoothstep(0.84, 1.0, skyT));

    // Blend painterly texture clouds once uploaded
    float volMask = cloudDens * uCloudReady * (0.25 + 0.75 * uAtmosphere);
    float mistMask = mistDens * uCloudReady * (0.25 + 0.75 * uAtmosphere);

    // Directional 3D shading on the painterly clouds from live Sun/Moon position!
    vec3 cNorm = normalize(vec3(-cDx * 5.2, -cDy * 5.2, 0.34));
    vec3 cLight = normalize(vec3((lightPos.x - p.x) / max(unit, 1.0), -(lightPos.y - p.y) / max(unit, 1.0), 0.62));
    float ndl = clamp(dot(cNorm, cLight) * 0.52 + 0.48, 0.0, 1.0);
    // Upper billows naturally catch extra zenith sky bounce
    float crown = smoothstep(0.15, 0.85, cloudDens) * 0.35 + ndl * 0.65;
    // Forward-scattering silver/golden lining around edges near the Moon or Sun
    float distToLight = length(p - lightPos) / max(unit, 1.0);
    float lightProx = exp(-distToLight * 1.45);
    float rim = smoothstep(0.05, 0.30, cloudDens) * (1.0 - smoothstep(0.32, 0.82, cloudDens));

    // Time-of-day cloud lighting palette (deep dramatic moonlight at night, warm coral dusk, ivory noon)
    vec3 nightShadow = vec3(0.045, 0.085, 0.165);
    vec3 nightMid    = vec3(0.14, 0.24, 0.40);
    vec3 nightLit    = vec3(0.62, 0.75, 0.90);

    vec3 dayShadow   = mix(uSkyTop * 0.72, vec3(0.42, 0.56, 0.68), 0.55);
    vec3 dayMid      = mix(uSkyHor, vec3(0.86, 0.90, 0.92), 0.55);
    vec3 dayLit      = vec3(0.99, 0.97, 0.93);

    vec3 twiShadow   = vec3(0.16, 0.17, 0.30);
    vec3 twiLit      = vec3(0.99, 0.70, 0.48);

    vec3 cShadow = mix(nightShadow, dayShadow, uDaylight);
    vec3 cMid    = mix(nightMid, dayMid, uDaylight);
    vec3 cLit    = mix(nightLit, dayLit, uDaylight);

    cShadow = mix(cShadow, twiShadow, uTwilight * 0.65);
    cLit    = mix(cLit, twiLit, uTwilight * 0.82);

    vec3 volCol = mix(cShadow, cMid, smoothstep(0.08, 0.52, crown));
    volCol = mix(volCol, cLit, smoothstep(0.46, 0.92, crown));
    // Add luminous moon/sun silver lining on cloud fringes
    vec3 rimCol = mix(vec3(0.76, 0.87, 1.0), vec3(1.0, 0.86, 0.68), clamp(uDaylight + uTwilight * 0.8, 0.0, 1.0));
    volCol += rimCol * rim * (0.28 + lightProx * 0.75);

    // High-altitude wispy mist layer behind primary towers
    vec3 mistCol = mix(cMid, cLit, 0.45 + 0.35 * lightProx);
    float mistAlpha = smoothstep(0.06, 0.65, mistMask) * mix(0.42, 0.54, uDaylight);
    col = mix(col, mistCol, mistAlpha);

    // Fallback subtle procedural veil
    vec3 procCol = mix(cMid, cLit, 0.55);
    col = mix(col, procCol, procCl * mix(0.18, 0.42, uDaylight) * (1.0 - uCloudReady * 0.65));

    // Composite primary sculptural volumetric cumulus banks!
    float volAlpha = smoothstep(0.05, 0.58, volMask) * mix(0.92, 0.86, uDaylight);
    // Softly dip density slightly right at horizon so sea mist blends seamlessly
    volAlpha *= smoothstep(1.0, 0.93, skyUv.y) * 0.25 + 0.75;
    col = mix(col, volCol, volAlpha);

    // Subtle atmospheric horizon marine mist softening the junction between clouds & sea
    float horMist = exp(-skyT * 10.5) * (0.24 + uWindGust * 0.12);
    vec3 horMistCol = mix(uSkyHor * 1.15, cLit, 0.25);
    col = mix(col, horMistCol, horMist * uAtmosphere);
  }

  // ---------- ocean & underwater ----------
  if (p.y > wl) {
    vec3 surface = vec3(0.0);
    vec3 under = vec3(0.0);

    // ---------- sea surface, seen from the shore ----------
    if (uDive < 1.0) {
      float dT = clamp((p.y - wl) / max(H - wl, 1.0), 0.0, 1.0);
      float z = 1.0 / (dT + 0.055);
      vec2 wuv = vec2((p.x - W * 0.5) / max(W, 1.0) * z - uParallax.x * 0.14, z);

      vec3 ripData = ripples(p, 2.35);
      vec2 rip = ripData.xy;
      float ripGlow = ripData.z;

      // Sample multi-wave ocean heightfield & analytical finite-difference normal
      vec2 wRip = rip * 0.0055;
      float hC = waveHeight(wuv + wRip, t, uWindDrift, chop);
      float hX = waveHeight(wuv + wRip + vec2(0.08, 0.0), t, uWindDrift, chop);
      float hZ = waveHeight(wuv + wRip + vec2(0.0, 0.08), t, uWindDrift, chop);
      // Fade normal steepness slightly near the distant horizon to prevent aliasing
      float normalAmp = mix(0.65, 1.35, smoothstep(0.0, 0.45, dT));
      vec3 N = normalize(vec3((hC - hX) * 2.6 * normalAmp - rip.x * 0.018, 1.0, (hC - hZ) * 2.2 * normalAmp - rip.y * 0.022));

      // Perspective view vector looking down toward the sea
      vec3 V = normalize(vec3(-(p.x - W * 0.5) / max(W, 1.0) * 0.55, 0.26 + dT * 0.72, 1.0));
      float fresnel = 0.07 + 0.93 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.4);

      // Deep ocean body color (far horizon to deep abyssal foreground)
      vec3 waterBody = mix(uWaterFar, uWaterNear, smoothstep(0.0, 0.92, pow(dT, 0.78)));

      // Reflected sky & painterly clouds shimmering on the undulating surface!
      vec3 reflSky = mix(uSkyHor, uSkyTop, clamp(0.12 + dT * 0.55 + N.z * 0.25, 0.0, 1.0));
      if (uCloudReady > 0.05) {
        vec2 rUv = vec2(p.x / max(W, 1.0) + N.x * 0.08, clamp(1.0 - dT * 0.85 + N.z * 0.06, 0.0, 1.0));
        float rCloud = sampleVolumetricClouds(rUv, uWindDrift, uParallax) * uCloudReady;
        vec3 rCloudCol = mix(vec3(0.45, 0.60, 0.80), vec3(0.95, 0.93, 0.88), uDaylight);
        rCloudCol = mix(rCloudCol, vec3(0.96, 0.66, 0.46), uTwilight * 0.75);
        reflSky = mix(reflSky, rCloudCol, rCloud * mix(0.42, 0.35, uDaylight) * (1.0 - dT * 0.5));
      }

      vec3 water = mix(waterBody, reflSky, fresnel * mix(0.68, 0.78, uDaylight));

      // Wave crest subtle shading & foreground swell sculpting
      water += (hC * 0.09) * mix(vec3(0.28, 0.42, 0.58), vec3(0.55, 0.82, 0.85), uDaylight);
      // Soft horizon atmospheric mist reflection near wl
      water = mix(water, uSkyHor * 0.92, (1.0 - smoothstep(0.0, 0.22, dT)) * 0.34);

      // Sparkling specular Moonpath / Sunpath glints using half-vector normal reflection
      float gx = lightPos.x;
      float gvis = max(uSun.z * uDaylight, max(uMoon.z, 0.42) * night * 0.85);
      float spread = 46.0 + dT * 260.0;
      float lane = exp(-pow((p.x - gx) / spread, 2.0));
      vec3 L = normalize(vec3((gx - p.x) / max(W, 1.0) * 1.4, mix(0.28, 0.58, uDaylight), -1.0));
      vec3 Hvec = normalize(L + V);
      float specBroad = pow(max(dot(N, Hvec), 0.0), 18.0);
      float specSparkle = pow(max(dot(N, Hvec), 0.0), 92.0);
      float microGlint = smoothstep(0.54, 0.78, noise(wuv * vec2(11.0, 6.0) + vec2(t * 0.35, -t * 0.85)));

      vec3 glintCol = mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.93, 0.78), uDaylight);
      glintCol = mix(glintCol, vec3(1.0, 0.72, 0.46), uTwilight * 0.85);
      water += glintCol * (specBroad * 0.28 + (specSparkle * 1.4 + microGlint * 0.48) * lane) * gvis * (0.4 + 0.6 * uAtmosphere);

      // Refracted headline ("Pasang") beneath the moving ocean surface
      if (uTextOn > 0.0) {
        vec2 disp = vec2(
          N.x * 38.0 + sin(p.y * 0.055 + t * 1.6) * 3.8,
          N.z * 16.0
        ) * (0.52 + dT * 0.95) + rip * 1.45;
        vec2 tuv = (p + vec2(0.0, uScroll) + disp) / uViewport;
        float a = texture2D(uText, tuv).a;
        vec3 inkTint = mix(uInk, water * 1.35 + glintCol * 0.14, 0.42);
        water = mix(water, inkTint, a * 0.76 * uTextOn * (1.0 - dT * 0.65));
      }

      // Interactive Nocturnal Bioluminescence (Noctiluca) & Day Sea-Foam Sparkle
      float bioCell = noise(wuv * vec2(14.0, 9.5) + vec2(t * 0.42, -t * 0.75)) * 0.65
                    + noise(wuv * vec2(29.0, 19.0) - vec2(t * 0.65, t * 0.4)) * 0.35;
      float bioSpark = smoothstep(0.32, 0.84, bioCell);
      if (night > 0.05) {
        // Organic cyan-turquoise bioluminescence blooming along disturbed ripple crests & wake
        vec3 bioCol = mix(vec3(0.08, 0.72, 0.86), vec3(0.55, 0.98, 1.0), bioSpark);
        float bioIntensity = ripGlow * (0.45 + 0.85 * bioSpark) * night;
        water += bioCol * bioIntensity * 0.78;
        // Very delicate natural bioluminescent sea-sparkle along wave crests near shoreline/waterline
        float crestBio = smoothstep(0.24, 0.56, hC) * smoothstep(0.66, 0.88, bioCell) * exp(-dT * 4.2);
        water += vec3(0.22, 0.86, 0.94) * crestBio * night * (0.14 + uWindGust * 0.18);
      }
      // Daytime sunlit whitecap shimmer on disturbed water & ripples
      if (uDaylight > 0.05) {
        float foamShimmer = ripGlow * (0.35 + 0.65 * bioSpark) * uDaylight;
        water += vec3(0.95, 0.97, 0.96) * foamShimmer * 0.32;
      }

      surface = water;
    }

    // ---------- the water column, seen from inside (Dive → Twilight) ----------
    if (uDive > 0.0) {
      float yN = p.y / max(H, 1.0);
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
      float snellX = exp(-pow((p.x / max(W, 1.0) - 0.46) * 1.55, 2.0));
      float surfRipple = 0.88 + 0.12 * sin(p.x * 0.014 + t * 0.9 + noise(vec2(p.x * 0.008, t * 0.25)) * 3.0);
      under += mix(vec3(0.1, 0.2, 0.2), vec3(0.28, 0.42, 0.39), snellX) * canopy * surfRipple * (1.0 - d) * day * 0.68;

      vec2 rip = ripples(p, 1.0).xy;
      if (uShafts > 0.0) {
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
        vec2 cp = p / (unit * 0.22) + rip * 0.008;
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

  // Organic waterline foam & delicate atmospheric shimmer where sea meets air.
  float foamNoise = noise(vec2(p.x * 0.045 - t * 0.35 - uWindDrift * 1.2, t * 0.3));
  float foamWidth = 2.0 + foamNoise * (2.6 + uWindGust * 1.8);
  float line = 1.0 - smoothstep(0.0, foamWidth, abs(p.y - wl));
  float wlOn = step(0.0, wl) * step(wl, H);
  vec3 foamCol = mix(vec3(0.76, 0.88, 0.96), vec3(0.98, 0.95, 0.90), uDaylight);
  foamCol = mix(foamCol, vec3(1.0, 0.82, 0.66), uTwilight * 0.55);
  col = mix(col, foamCol, line * (0.48 + 0.34 * foamNoise) * wlOn);

  // Subtle nocturnal waterline bioluminescent gleam
  float lineBio = (1.0 - smoothstep(0.0, 7.5, abs(p.y - wl))) * smoothstep(0.55, 0.88, foamNoise);
  col += vec3(0.20, 0.84, 0.94) * lineBio * night * (0.14 + uWindGust * 0.16) * wlOn * (1.0 - uDive);

  // Subtle cinematic edge vignette
  vec2 q = vUv - 0.5;
  col *= 1.0 - dot(q, q) * 0.32;
  gl_FragColor = vec4(col, 1.0);
}
`;
