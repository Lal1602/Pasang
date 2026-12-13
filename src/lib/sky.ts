import { clamp, hexToRgb, lerp, mixRgb, smoothstep, type RGB } from "./math";

/**
 * A 24-hour cinematic maritime palette with deep nocturnal contrast and rich
 * golden-hour transitions. Each key: hour, sky top, sky at horizon, water near
 * the horizon, water close to the viewer.
 */
const KEYS: [number, string, string, string, string][] = [
  [0, "#040A16", "#10223A", "#0A1A29", "#040B13"],
  [4.6, "#060F1E", "#172A44", "#0C1E2E", "#050D16"],
  [5.4, "#1A2746", "#A9757E", "#23394D", "#0B1925"],
  [6.25, "#4E7095", "#F1C096", "#456F80", "#132C39"],
  [7.8, "#6795B6", "#EFE2CB", "#2E7886", "#103442"],
  [12, "#4C85AC", "#E8DFCE", "#216D7E", "#0B2E3C"],
  [15.6, "#6490AE", "#EED7B8", "#2C7380", "#0F313E"],
  [17.2, "#545D80", "#EEA770", "#395E70", "#112936"],
  [18.0, "#1F2747", "#D97A55", "#273C4F", "#0A1B27"],
  [18.75, "#0A1429", "#283959", "#0F2032", "#06101A"],
  [19.35, "#040A16", "#10223A", "#0A1A29", "#040B13"],
  [24, "#040A16", "#10223A", "#0A1A29", "#040B13"],
];

const PARSED = KEYS.map(([h, ...c]) => [h, ...c.map(hexToRgb)] as [number, RGB, RGB, RGB, RGB]);

export type Sky = {
  top: RGB;
  horizon: RGB;
  water: RGB;
  waterNear: RGB;
  /** 0 at night … 1 in full day. */
  daylight: number;
  /** 0 away from dawn/dusk … 1 at golden-hour twilight peak. */
  twilight: number;
  /** Approximate solar elevation in degrees (-90 … +90). */
  sunDeg: number;
  /** Concise astronomical period label for editorial telemetry. */
  phaseLabel: string;
  /** Sun and moon: x 0…1 across the sky, y = elevation -1…1. */
  sun: { x: number; y: number };
  moon: { x: number; y: number };
};

function bodyPosition(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  return { x: lerp(0.12, 0.88, (h - 6) / 12), y: Math.sin((Math.PI * (h - 6)) / 12) };
}

/** 0 at night … 1 in full day, by local hour. */
export function daylightAt(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  return smoothstep(5.2, 6.8, h) * (1 - smoothstep(17.5, 18.95, h));
}

function twilightAt(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  const dawn = Math.exp(-Math.pow((h - 6.0) / 0.85, 2));
  const dusk = Math.exp(-Math.pow((h - 17.9) / 0.85, 2));
  return clamp(Math.max(dawn, dusk));
}

function phaseLabelAt(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h < 4.75) return "Deep night";
  if (h < 5.55) return "Nautical dawn";
  if (h < 6.85) return "Golden dawn";
  if (h < 10.5) return "Morning sea";
  if (h < 14.5) return "High zenith";
  if (h < 16.9) return "Afternoon swell";
  if (h < 18.25) return "Golden dusk";
  if (h < 19.25) return "Civil twilight";
  if (h < 20.4) return "Astronomical twilight";
  return "Deep night";
}

export function skyAt(hour: number, moonPhase: number): Sky {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < PARSED.length - 2 && PARSED[i + 1][0] <= h) i++;
  const a = PARSED[i];
  const b = PARSED[i + 1];
  const t = smoothstep(0, 1, (h - a[0]) / (b[0] - a[0]));
  const sun = bodyPosition(h);
  const sunDeg = Math.asin(clamp(sun.y, -1, 1)) * (180 / Math.PI);
  return {
    top: mixRgb(a[1], b[1], t),
    horizon: mixRgb(a[2], b[2], t),
    water: mixRgb(a[3], b[3], t),
    waterNear: mixRgb(a[4], b[4], t),
    daylight: daylightAt(h),
    twilight: twilightAt(h),
    sunDeg,
    phaseLabel: phaseLabelAt(h),
    sun,
    moon: bodyPosition(h - 24 * moonPhase),
  };
}
