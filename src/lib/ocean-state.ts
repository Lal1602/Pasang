"use client";

export type WaterRippleEvent = {
  x: number;
  y: number;
  s: number;
};

export type WindBurstEvent = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  strength: number;
};

export type WaterBurstEvent = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  strength: number;
};

/** Shared between the DOM sections, living particle canvas, and the WebGL ocean. */
export const oceanState = {
  /** Document-space y (px) of the hero waterline; set by the hero. */
  heroWater: 0,
  /** Target visibility of the refracted headline under the water, 0…1. */
  textOn: 0,
  /** Target reveal of atmospheric clouds & moonlight bloom after preloader, 0…1. */
  atmosphereOn: 0,
  /** Ask the ocean to redraw the headline texture (fonts/resize/intro). */
  textDirty: true,
  /** Pinned dive progress 0…1, written by the dive section. */
  dive: 0,
  ready: false,
  /** True while something opaque (the preloader) covers the whole screen. */
  held: false,
  /** Smoothed normalized hero cursor parallax (-1…1), shared between DOM & GL. */
  parallaxX: 0,
  parallaxY: 0,
  /** Cumulative wind drift (in arbitrary units) and active decaying gust (0…1). */
  windDrift: 0,
  windVelocity: 0.16,
  windGust: 0,
  /** Taps waiting to become WebGL ripples; y is in document px. */
  pending: [] as WaterRippleEvent[],
  /** Interactive sky wind gestures consumed by the living canvas & shader. */
  windBursts: [] as WindBurstEvent[],
  /** Interactive ocean touches consumed by bioluminescent & spray particle canvas. */
  waterBursts: [] as WaterBurstEvent[],
};
