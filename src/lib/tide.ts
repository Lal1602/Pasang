import { moonInfo } from "./moon";

/**
 * A *lunar estimate* of the tide, not a navigational prediction.
 *
 * The principal lunar tide (M2) peaks when the moon crosses the local meridian
 * and again ~12h25m later. The moon's hour angle follows from the sun's hour
 * angle minus the phase, so the curve stays continuous across midnight and
 * across phase wrap. Spring tides (new/full) get the full range, neap tides
 * (quarters) roughly 40 % of it. Real coasts add a local lag we don't know.
 */
const HOUR = 3_600_000;

function localHours(ms: number) {
  const offset = new Date(ms).getTimezoneOffset() * 60_000;
  return (ms - offset) / HOUR;
}

/** Tide height for a timestamp, 0 (low) … 1 (high). */
export function tideHeight(ms: number) {
  const { phase } = moonInfo(ms);
  const sunAngle = (2 * Math.PI * (localHours(ms) - 12)) / 24;
  const moonAngle = sunAngle - 2 * Math.PI * phase;
  const range = 0.65 + 0.35 * Math.cos(4 * Math.PI * phase);
  return 0.5 + 0.5 * range * Math.cos(2 * moonAngle);
}

export type TideInfo = {
  height: number;
  rising: boolean;
  /** Next high or low water, as a timestamp. */
  nextTurn: number;
  nextTurnIsHigh: boolean;
  /** 1 at spring tide, ~0.3 at neap. */
  range: number;
};

export function tideInfo(ms: number): TideInfo {
  const height = tideHeight(ms);
  const rising = tideHeight(ms + 60_000) > height;
  const { phase } = moonInfo(ms);
  const range = 0.65 + 0.35 * Math.cos(4 * Math.PI * phase);

  // Walk forward to the next extremum, then refine.
  const step = 5 * 60_000;
  let t = ms;
  let prev = height;
  let dir = rising;
  for (let i = 0; i < 160; i++) {
    t += step;
    const h = tideHeight(t);
    const nowRising = h > prev;
    if (nowRising !== dir) break;
    prev = h;
    dir = nowRising;
  }
  let lo = t - 2 * step;
  let hi = t;
  for (let i = 0; i < 20; i++) {
    const m1 = lo + (hi - lo) / 3;
    const m2 = hi - (hi - lo) / 3;
    const better = rising ? tideHeight(m1) < tideHeight(m2) : tideHeight(m1) > tideHeight(m2);
    if (better) lo = m1;
    else hi = m2;
  }
  return { height, rising, nextTurn: (lo + hi) / 2, nextTurnIsHigh: rising, range };
}
