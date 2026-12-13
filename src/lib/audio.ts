"use client";

import { clamp, lerp } from "./math";

/**
 * Maritime soundscape synthesised from procedural noise — zero audio files.
 * Combines:
 *  - Brown-noise surf with slow LFO swell (low-pass closes as you dive).
 *  - Soft bandpass sea breeze that blooms when stirring the hero sky.
 *  - Delicate frothy shimmer when disturbing the water surface.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let filter: BiquadFilterNode | null = null;
let swellDepth: GainNode | null = null;
let windGain: GainNode | null = null;
let windFilter: BiquadFilterNode | null = null;
let sprayGain: GainNode | null = null;
let sprayFilter: BiquadFilterNode | null = null;
let on = false;
let lastWindAt = 0;
let lastWaterAt = 0;

function build() {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = new Ctx();
  const seconds = 6;
  const len = ctx.sampleRate * seconds;

  // Brown noise buffer for deep ocean surf.
  const surfBuf = ctx.createBuffer(2, len, ctx.sampleRate);
  // Pink-ish airy noise buffer for wind gusts and delicate foam splash.
  const airBuf = ctx.createBuffer(2, len, ctx.sampleRate);

  for (let c = 0; c < 2; c++) {
    const surfData = surfBuf.getChannelData(c);
    const airData = airBuf.getChannelData(c);
    let last = 0;
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      surfData[i] = last * 3.2;

      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      airData[i] = (b0 + b1 + b2 + white * 0.1848) * 0.14;
    }
  }

  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  // Voice 1: ocean surf + slow swell LFO
  const src = ctx.createBufferSource();
  src.buffer = surfBuf;
  src.loop = true;

  filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  filter.Q.value = 0.3;

  const swell = ctx.createGain();
  swell.gain.value = 0.55;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 1 / 7.5;
  swellDepth = ctx.createGain();
  swellDepth.gain.value = 0.35;
  lfo.connect(swellDepth).connect(swell.gain);

  src.connect(filter).connect(swell).connect(master);
  src.start();
  lfo.start();

  // Voice 2: responsive sea breeze (idle whisper + interactive wind gusts)
  const airSrc = ctx.createBufferSource();
  airSrc.buffer = airBuf;
  airSrc.loop = true;

  windFilter = ctx.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 420;
  windFilter.Q.value = 1.4;

  windGain = ctx.createGain();
  windGain.gain.value = 0.04;

  airSrc.connect(windFilter).connect(windGain).connect(master);

  // Voice 3: frothy water-stir shimmer (triggers gently when touching the sea)
  sprayFilter = ctx.createBiquadFilter();
  sprayFilter.type = "bandpass";
  sprayFilter.frequency.value = 1250;
  sprayFilter.Q.value = 0.9;

  sprayGain = ctx.createGain();
  sprayGain.gain.value = 0.0001;

  airSrc.connect(sprayFilter).connect(sprayGain).connect(master);
  airSrc.start();
}

export const isSoundOn = () => on;

export async function setSound(next: boolean) {
  if (next && !ctx) build();
  if (!ctx || !master) return;
  on = next;
  const t = ctx.currentTime;
  if (next) {
    await ctx.resume();
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(0.45, t, 0.6);
  } else {
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(0, t, 0.25);
    setTimeout(() => !on && ctx?.suspend(), 1200);
  }
}

/** Called every frame while on; cheap because setTargetAtTime only schedules. */
export function setSoundEnvironment(metres: number, tideRange: number, daylight = 0.5, windGust = 0) {
  if (!on || !ctx || !filter || !swellDepth) return;
  const t = ctx.currentTime;
  const d = clamp(Math.log10(1 + metres) / 3.4);
  const surfaceBright = lerp(740, 1020, daylight) + windGust * 260;
  filter.frequency.setTargetAtTime(lerp(surfaceBright, 140, d), t, 0.45);
  swellDepth.gain.setTargetAtTime(lerp(0.2 + 0.25 * tideRange + windGust * 0.08, 0.05, d), t, 0.45);

  if (windGain && windFilter) {
    const surfaceAir = (1 - smoothsurface(d)) * (0.04 + windGust * 0.22);
    windGain.gain.setTargetAtTime(surfaceAir, t, 0.32);
    windFilter.frequency.setTargetAtTime(lerp(360, 760, clamp(daylight * 0.45 + windGust * 0.75)), t, 0.35);
  }
}

function smoothsurface(d: number) {
  const x = clamp(d / 0.22);
  return x * x * (3 - 2 * x);
}

/** Trigger an airy maritime breeze swell when the visitor stirs the sky. */
export function triggerWindAudio(strength = 0.6) {
  if (!on || !ctx || !windGain || !windFilter) return;
  const now = performance.now();
  if (now - lastWindAt < 180) return;
  lastWindAt = now;
  const s = clamp(strength, 0.15, 1);
  const t = ctx.currentTime;
  windFilter.frequency.cancelScheduledValues(t);
  windFilter.frequency.setTargetAtTime(lerp(460, 920, s), t, 0.14);
  windFilter.frequency.setTargetAtTime(400, t + 0.45, 0.8);
  windGain.gain.cancelScheduledValues(t);
  windGain.gain.setTargetAtTime(0.08 + s * 0.2, t, 0.14);
  windGain.gain.setTargetAtTime(0.04, t + 0.55, 0.9);
}

/** Trigger a soft foam/surf shimmer when the visitor ripples the water. */
export function triggerWaterAudio(strength = 0.6) {
  if (!on || !ctx || !sprayGain || !sprayFilter) return;
  const now = performance.now();
  if (now - lastWaterAt < 140) return;
  lastWaterAt = now;
  const s = clamp(strength, 0.15, 1);
  const t = ctx.currentTime;
  sprayFilter.frequency.cancelScheduledValues(t);
  sprayFilter.frequency.setTargetAtTime(lerp(900, 1650, s), t, 0.05);
  sprayFilter.frequency.setTargetAtTime(620, t + 0.2, 0.35);
  sprayGain.gain.cancelScheduledValues(t);
  sprayGain.gain.setTargetAtTime(0.03 + s * 0.12, t, 0.04);
  sprayGain.gain.setTargetAtTime(0.0001, t + 0.16, 0.28);
}
