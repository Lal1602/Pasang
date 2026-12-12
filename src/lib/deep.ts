"use client";

/**
 * Shared between the midnight lantern, the creatures canvas, the bioluminescent
 * plankton/marine-snow atmosphere, and the Atolla's alarm. Written and read per
 * frame; nothing here touches the DOM.
 */

/** The lantern's live state in midnight-section coordinates (written by Lantern). */
export const lanternState = {
  x: -9999,
  y: -9999,
  /** Current scale multiplier of the lantern radius (breathing + press-and-hold focus). */
  scale: 1,
  /** Press-and-hold focus intensity in 0…1. */
  boost: 0,
  /** Timestamp (performance.now() / 1000) and origin of the latest underwater pressure ripple. */
  pulseAt: -99,
  pulseX: 0,
  pulseY: 0,
};

/** When the Atolla was last startled, in performance.now() seconds. */
export const deepState = {
  alarmAt: -99,
  /** Specimen IDs illuminated by the visitor's lantern in Fig. 3. */
  found: new Set<string>(),
};

const foundListeners = new Set<() => void>();

/** Records a Fig. 3 specimen as discovered by the lantern and notifies subscribers once. */
export function markFound(id: string) {
  if (deepState.found.has(id)) return;
  deepState.found.add(id);
  foundListeners.forEach((cb) => cb());
}

export function onFoundChange(cb: () => void) {
  foundListeners.add(cb);
  return () => {
    foundListeners.delete(cb);
  };
}

/**
 * The CSS `.lantern` hole: a 260vmax square whose radial gradient reaches its
 * closest side, so radius 130vmax. Darkness alpha at fractions of that radius.
 * Balanced ~25% wider core with smooth exponential underwater attenuation;
 * kept in lockstep with `.lantern` in globals.css and `Deep.tsx`.
 */
export const LANTERN_RADIUS_VMAX = 130;
export const LANTERN_DARK: readonly [number, number][] = [
  [0.062, 0],
  [0.092, 0.34],
  [0.125, 0.72],
  [0.16, 0.93],
  [0.205, 1],
];

/** How long the Atolla's pinwheel lasts (s). */
export const ALARM_SECONDS = 2.4;
