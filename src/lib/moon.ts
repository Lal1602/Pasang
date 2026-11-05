/**
 * Moon phase from the mean synodic month, anchored to the new moon of
 * 2000-01-06 18:14 UTC. Accurate to within a few hours, which is plenty for
 * drawing the disc and naming the phase.
 */
export const SYNODIC_DAYS = 29.530588853;
const REFERENCE_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const DAY = 86_400_000;

export type MoonInfo = {
  /** Days since the last new moon (0 … 29.53). */
  age: number;
  /** 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter. */
  phase: number;
  /** Illuminated fraction of the disc, 0 … 1. */
  illumination: number;
  waxing: boolean;
  name: string;
};

const NAMES: [number, string][] = [
  [1.84566, "New moon"],
  [5.53699, "Waxing crescent"],
  [9.22831, "First quarter"],
  [12.91963, "Waxing gibbous"],
  [16.61096, "Full moon"],
  [20.30228, "Waning gibbous"],
  [23.99361, "Last quarter"],
  [27.68493, "Waning crescent"],
  [Infinity, "New moon"],
];

export function moonInfo(ms: number): MoonInfo {
  let age = ((ms - REFERENCE_NEW_MOON) / DAY) % SYNODIC_DAYS;
  if (age < 0) age += SYNODIC_DAYS;
  const phase = age / SYNODIC_DAYS;
  const illumination = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  const name = NAMES.find(([limit]) => age < limit)![1];
  return { age, phase, illumination, waxing: phase < 0.5, name };
}

/**
 * SVG path of the lit part of a disc of radius r centred at (0,0).
 * Waxing light comes from the right (northern-hemisphere convention).
 */
export function litPath(phase: number, r: number) {
  const k = Math.cos(2 * Math.PI * phase); // 1 new … -1 full
  const waxing = phase < 0.5;
  const rx = Math.abs(k) * r;
  const outer = waxing ? 1 : 0;
  const inner = waxing ? (k > 0 ? 0 : 1) : k > 0 ? 1 : 0;
  return `M0,${-r}A${r},${r} 0 0 ${outer} 0,${r}A${rx.toFixed(3)},${r} 0 0 ${inner} 0,${-r}Z`;
}
