"use client";

import { clamp, lerp } from "./math";

/**
 * Surf synthesised from brown noise: a low-pass filter for the hiss, and a slow
 * LFO on the gain for the swell. No audio files. The filter closes as you dive.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let filter: BiquadFilterNode | null = null;
let swellDepth: GainNode | null = null;
let on = false;

function build() {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = new Ctx();
  const seconds = 6;
  const buffer = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.2;
    }
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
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

  master = ctx.createGain();
  master.gain.value = 0;
  src.connect(filter).connect(swell).connect(master).connect(ctx.destination);
  src.start();
  lfo.start();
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
export function setSoundEnvironment(metres: number, tideRange: number) {
  if (!on || !ctx || !filter || !swellDepth) return;
  const d = clamp(Math.log10(1 + metres) / 3.4);
  filter.frequency.setTargetAtTime(lerp(950, 140, d), ctx.currentTime, 0.5);
  swellDepth.gain.setTargetAtTime(lerp(0.2 + 0.25 * tideRange, 0.05, d), ctx.currentTime, 0.5);
}
