"use client";

import { useSyncExternalStore } from "react";
import { getSky } from "./sky-store";
import { addTick } from "./ticker";
import { tideInfo } from "./tide";

/** Two full tidal cycles (24 h 50 min) … */
const SPAN = (24 * 60 + 50) * 60_000;
/** … played in this many seconds. */
const SECONDS = 28;
/** React subscribers hear about it this often; per-frame readers use `lapse` directly. */
const EMIT_EVERY = 0.08;

/**
 * A fast-forwarded day of tides for the shore. While it plays, the beach reads
 * its water level from here instead of the live estimate; it starts and ends
 * on the real "now", so handing back is seamless.
 */
export const lapse = { active: false, ms: 0, height: 0, rising: true };

type Snapshot = { active: boolean; ms: number; height: number; rising: boolean };
let snapshot: Snapshot = { ...lapse };
const listeners = new Set<() => void>();
const emit = () => {
  snapshot = { ...lapse };
  listeners.forEach((l) => l());
};

let stopTick: (() => void) | null = null;

export function playLapse() {
  stopLapse();
  const from = getSky().ms;
  // Wall-clock, not frame deltas: a slow device still gets its day in the same time.
  const started = performance.now();
  let sinceEmit = EMIT_EVERY;
  lapse.active = true;
  stopTick = addTick((_, dt) => {
    const u = Math.min(1, (performance.now() - started) / 1000 / SECONDS);
    // Ease in and out so the water gathers speed, then settles back on now.
    const p = 0.5 - 0.5 * Math.cos(Math.PI * u);
    const info = tideInfo(from + p * SPAN);
    lapse.ms = from + p * SPAN;
    lapse.height = info.height;
    lapse.rising = info.rising;
    sinceEmit += dt;
    if (u >= 1) stopLapse();
    else if (sinceEmit >= EMIT_EVERY) {
      sinceEmit = 0;
      emit();
    }
  });
}

export function stopLapse() {
  stopTick?.();
  stopTick = null;
  if (!lapse.active) return;
  lapse.active = false;
  emit();
}

/** The tide height the shore should show right now (0 low … 1 high). */
export const tideHeightNow = () => (lapse.active ? lapse.height : getSky().tide.height);

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const server: Snapshot = { active: false, ms: 0, height: 0, rising: true };

export function useLapse() {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => server,
  );
}
