/**
 * Shared state of the surf on the shore, written by the Surf canvas and read
 * per frame elsewhere: Footprints (what the water has reached) and the depth
 * surface probe (so the header knows when it sits over open sea).
 */
export const surf = {
  /** How far the water reaches right now at a given x, in section px (-1 = nowhere). */
  edgeAt: (() => -1) as (x: number) => number,
  /** Bottom of the band of open sea at the top of the shore, in section px. */
  seaBottom: 0,
};
