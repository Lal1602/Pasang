import { hexToRgb, lerp, mixRgb, smoothstep, type RGB } from "./math";

/**
 * A muted 24-hour palette. Each key: hour, sky top, sky at horizon,
 * water near the horizon, water close to the viewer.
 */
const KEYS: [number, string, string, string, string][] = [
  [0, "#0F1B26", "#26384A", "#13232F", "#0A1620"],
  [4.5, "#141F2E", "#2E3B4E", "#172633", "#0B1722"],
  [5.6, "#3A4560", "#B69A9A", "#33495A", "#142632"],
  [6.5, "#7F98AE", "#F0CDB0", "#5D8590", "#1E3C48"],
  [8, "#A6C4D0", "#F1E4CF", "#4F8F98", "#1C4652"],
  [12, "#93BFD2", "#F3ECDF", "#3F8D96", "#174552"],
  [15.5, "#9CBCC8", "#F2E2C8", "#46898F", "#18434F"],
  [17.3, "#C2A88F", "#F1C597", "#5B8087", "#1C3D48"],
  [18.3, "#6C6A86", "#DE9F7F", "#445B6B", "#162E3A"],
  [19.3, "#2E3852", "#77708A", "#24343F", "#0E1D27"],
  [20.5, "#16212F", "#33425A", "#16252F", "#0A1620"],
  [24, "#0F1B26", "#26384A", "#13232F", "#0A1620"],
];

const PARSED = KEYS.map(([h, ...c]) => [h, ...c.map(hexToRgb)] as [number, RGB, RGB, RGB, RGB]);

export type Sky = {
  top: RGB;
  horizon: RGB;
  water: RGB;
  waterNear: RGB;
  /** 0 at night … 1 in full day. */
  daylight: number;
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
  return smoothstep(5.3, 7, h) * (1 - smoothstep(17.8, 19.4, h));
}

export function skyAt(hour: number, moonPhase: number): Sky {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < PARSED.length - 2 && PARSED[i + 1][0] <= h) i++;
  const a = PARSED[i];
  const b = PARSED[i + 1];
  const t = smoothstep(0, 1, (h - a[0]) / (b[0] - a[0]));
  return {
    top: mixRgb(a[1], b[1], t),
    horizon: mixRgb(a[2], b[2], t),
    water: mixRgb(a[3], b[3], t),
    waterNear: mixRgb(a[4], b[4], t),
    daylight: daylightAt(h),
    sun: bodyPosition(h),
    moon: bodyPosition(h - 24 * moonPhase),
  };
}
