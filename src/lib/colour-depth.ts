import { clamp } from "./math";

/**
 * How water eats colour. Sunlight is split into five bands (red, orange,
 * yellow, green, blue), each absorbed at its own rate in clear ocean water.
 * Approximate diffuse attenuation, per metre; the order is what matters and
 * matches NOAA: red goes first, blue reaches deepest.
 */
export const KD = [0.35, 0.2, 0.07, 0.045, 0.02] as const;

/** Depth where about 1% of each band is left: ln(100) / Kd → 13, 23, 66, 102, 230 m. */
export const ONE_PERCENT = KD.map((k) => Math.log(100) / k);

/** Linear-RGB contribution of each band under white light. Sums to (1, 1, 1). */
const BASIS = [
  [0.55, 0, 0],
  [0.3, 0.12, 0],
  [0.15, 0.33, 0],
  [0, 0.4, 0.15],
  [0, 0.15, 0.85],
] as const;
const LUMA = BASIS.map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b);

export const MAX_DEPTH = 200;

/** Square-root depth scale: the first metres, where the colours go, get the most room. */
export const depthToY = (m: number) => Math.sqrt(clamp(m / MAX_DEPTH));
export const yToDepth = (y: number) => clamp(y) ** 2 * MAX_DEPTH;

/** Reflectance per band for each painted part of the specimen. */
export const FISH = {
  body: [0.95, 0.3, 0.08, 0.04, 0.06],
  fin: [0.92, 0.9, 0.86, 0.42, 0.06],
  stripe: [0.05, 0.06, 0.1, 0.32, 0.86],
  rim: [0.93, 0.91, 0.89, 0.86, 0.82],
} as const;
export type FishPart = keyof typeof FISH;

export const transmit = (band: number, m: number) => Math.exp(-KD[band] * m);

/** How much of a band is still visible, 1 at the surface → 0 where 1% is left. */
export const bandLeft = (band: number, m: number) => clamp(1 + Math.log10(transmit(band, m)) / 2);

/** NOAA: in clear water, visible light drops about tenfold for every 75 m. */
export const lightLeft = (m: number) => Math.pow(10, -m / 75);

const encode = (c: number) => {
  const v = clamp(c);
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
};

/**
 * sRGB (0–255) of a surface with reflectance `refl`, seen in daylight filtered
 * through `m` metres of water. The eye partly adapts to the dimmer light, so
 * whites drift blue rather than simply going dark.
 */
export function seenAt(refl: readonly number[], m: number): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  let ambient = 0;
  for (let i = 0; i < 5; i++) {
    const t = transmit(i, m);
    ambient += t * LUMA[i];
    r += refl[i] * t * BASIS[i][0];
    g += refl[i] * t * BASIS[i][1];
    b += refl[i] * t * BASIS[i][2];
  }
  const exposure = Math.pow(Math.max(ambient, 1e-4), -0.36);
  // A soft shoulder instead of clipping, and colour that thins out with the
  // light, keep the deep blues muted — never neon.
  const tone = (c: number) => {
    const v = c * exposure;
    return (1.35 * v) / (1 + 0.35 * v);
  };
  const tr = tone(r);
  const tg = tone(g);
  const tb = tone(b);
  const luma = 0.2126 * tr + 0.7152 * tg + 0.0722 * tb;
  const sat = 0.55 + 0.45 * ambient;
  const out = (c: number) => encode(luma + (c - luma) * sat) * 255;
  return [out(tr), out(tg), out(tb)];
}

const hex2 = (v: number) => Math.round(v).toString(16).padStart(2, "0");
export const toHex = (c: readonly number[]) => `#${hex2(c[0])}${hex2(c[1])}${hex2(c[2])}`.toUpperCase();
export const toCss = (c: readonly number[]) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])})`;

/**
 * 5×4 SVG feColorMatrix string reproducing the exact 5-band underwater spectral
 * attenuation, eye exposure adaptation, and saturation rolloff of `seenAt` on a
 * full-colour raster specimen, interpolated smoothly toward identity under a
 * white submersible lamp (`lamp` in 0…1).
 */
export function depthColorMatrix(m: number, lamp: number): string {
  let tr = 0;
  let tg = 0;
  let tb = 0;
  let ambient = 0;
  for (let i = 0; i < 5; i++) {
    const t = transmit(i, m);
    ambient += t * LUMA[i];
    tr += t * BASIS[i][0];
    tg += t * BASIS[i][1];
    tb += t * BASIS[i][2];
  }
  const exposure = Math.pow(Math.max(ambient, 1e-4), -0.36);
  const tone = (c: number) => {
    const v = c * exposure;
    return (1.35 * v) / (1 + 0.35 * v);
  };
  const gR = clamp(tone(tr), 0, 1.4);
  const gG = clamp(tone(tg), 0, 1.4);
  const gB = clamp(tone(tb), 0, 1.4);
  const sat = 0.55 + 0.45 * ambient;
  const inv = 1 - sat;
  const k = clamp(lamp, 0, 1);
  const mix = (depthVal: number, idVal: number) => (depthVal + (idVal - depthVal) * k).toFixed(4);

  const rR = mix(gR * (sat + inv * 0.2126), 1);
  const rG = mix(gG * (inv * 0.7152), 0);
  const rB = mix(gB * (inv * 0.0722), 0);

  const gR2 = mix(gR * (inv * 0.2126), 0);
  const gG2 = mix(gG * (sat + inv * 0.7152), 1);
  const gB2 = mix(gB * (inv * 0.0722), 0);

  const bR = mix(gR * (inv * 0.2126), 0);
  const bG = mix(gG * (inv * 0.7152), 0);
  const bB = mix(gB * (sat + inv * 0.0722), 1);

  return `${rR} ${rG} ${rB} 0 0 ${gR2} ${gG2} ${gB2} 0 0 ${bR} ${bG} ${bB} 0 0 0 0 0 1 0`;
}
