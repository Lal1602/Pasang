"use client";

/** Shared between the DOM sections and the WebGL ocean, read every frame. */
export const oceanState = {
  /** Document-space y (px) of the hero waterline; set by the hero. */
  heroWater: 0,
  /** Target visibility of the refracted headline under the water, 0…1. */
  textOn: 0,
  /** Ask the ocean to redraw the headline texture (fonts/resize/intro). */
  textDirty: true,
  /** Pinned dive progress 0…1, written by the dive section. */
  dive: 0,
  ready: false,
  /** True while something opaque (the preloader) covers the whole screen. */
  held: false,
  /** Taps waiting to become ripples; y is in document px so a ripple stays where the water was touched. */
  pending: [] as { x: number; y: number; s: number }[],
};
