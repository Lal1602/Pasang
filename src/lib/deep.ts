"use client";

/**
 * Shared between the midnight lantern, the creatures canvas and the Atolla's
 * alarm. Written and read per frame; nothing here touches the DOM.
 */

/** The lantern hole's centre, in midnight-section coordinates (written by Lantern). */
export const lanternState = { x: -9999, y: -9999 };

/** When the Atolla was last startled, in performance.now() seconds. */
export const deepState = { alarmAt: -99 };

/**
 * The CSS `.lantern` hole: a 260vmax square whose radial gradient reaches its
 * closest side, so radius 130vmax. Darkness alpha at fractions of that radius.
 * The creatures canvas reveals bodies with exactly the inverse.
 */
export const LANTERN_RADIUS_VMAX = 130;
export const LANTERN_DARK: readonly [number, number][] = [
  [0.05, 0],
  [0.095, 0.72],
  [0.13, 0.96],
  [0.17, 1],
];

/** How long the Atolla's pinwheel lasts (s). */
export const ALARM_SECONDS = 2.4;
