import { ALARM_SECONDS, deepState } from "@/lib/deep";
import { Chain, type Creature, litFill, noise1, rgba, ribbon, rimLight, seeded, smooth, stamp } from "./kit";

const W = 240;
const H = 260;
const LAPPETS = 16;
/** Atolla is deep red, a colour that reads as black down here. The lamp gives it back. */
const BASE = [58, 10, 18, 0.5] as const;
const LIT = [178, 46, 54, 0.82] as const;
const FLESH = [236, 200, 194] as const;
const BLUE = "150, 200, 240";

/**
 * Atolla wyvillei: a crown jelly whose bell beats (a quick squeeze, a slow
 * relax) and rises a little on every beat; short tentacles flare and trail,
 * one long tentacle drifts. Startled, a blue light runs round its rim.
 */
export function createAtolla(seed: number, lite: boolean): Creature {
  const rand = seeded(seed);
  const nz = noise1(seed + 7);
  const period = 3.3 + rand() * 0.7;
  const phase0 = rand() * period;
  let lag = 0;
  let cx = 120;
  let my = 100;
  let hw = 80;
  let hh = 64;
  let c = 0;
  let primed = false;

  const nT = lite ? 12 : 18;
  const tents = Array.from({ length: nT }, (_, i) => ({
    u: (i + 0.5) / nT + (rand() - 0.5) * 0.02,
    back: i % 2 === 1,
    chain: new Chain(lite ? 5 : 7, 4 + rand() * 1.8),
    phase: rand() * 6.283,
    width: 1.1 + rand() * 0.8,
  }));
  const long = { u: 0.64, chain: new Chain(lite ? 16 : 26, 6 + rand()), phase: rand() * 6.283 };

  const beat = (t: number) => {
    const f = (((t + phase0) / period) % 1 + 1) % 1;
    return f < 0.2 ? Math.sin((f / 0.2) * Math.PI * 0.5) : 0.5 + 0.5 * Math.cos((Math.PI * (f - 0.2)) / 0.8);
  };
  const anchorX = (u: number) => cx + (u * 2 - 1) * hw * 0.93;

  const step = (dt: number, t: number) => {
    c = beat(t);
    lag += (c - lag) * (1 - Math.exp(-dt * 2.2));
    cx = 120 + 7 * nz(t * 0.12);
    my = 102 + 5 * Math.sin(t * 0.33 + seed) - 8 * lag;
    hw = 80 * (1 - 0.13 * c);
    hh = 64 * (1 + 0.08 * c);
    for (const tn of tents) {
      const ax = anchorX(tn.u);
      const ay = my + (tn.back ? -2 : 3);
      if (!primed) tn.chain.reset(ax, ay, (tn.u * 2 - 1) * 0.6, 1);
      tn.chain.pin(ax, ay);
      const flare = (tn.u * 2 - 1) * 46 * c;
      tn.chain.step(dt, flare, 24, 0.9, (i) => [9 * nz(t * 0.45 + tn.phase + i * 0.3), -30 * c * (1 - i / tn.chain.n)], 3);
    }
    const lx = anchorX(long.u);
    if (!primed) long.chain.reset(lx, my + 3, 0.2, 1);
    long.chain.pin(lx, my + 3);
    long.chain.step(dt, 0, 16, 0.94, (i) => [16 * nz(t * 0.22 + long.phase + i * 0.12), -6 * c], 4);
    primed = true;
  };

  const tentacle = (ctx: CanvasRenderingContext2D, ch: Chain, width: number, a: number) => {
    const [xs, ys] = smooth(ch.x, ch.y, ch.n, 3);
    ctx.fillStyle = rgba(FLESH, a);
    ctx.fill(ribbon(xs, ys, xs.length, (u) => width * (1 - u * 0.82)));
  };

  return {
    w: W,
    h: H,
    step: (dt, t) => step(dt, t),
    body(ctx, lamp, t) {
      const top = my - hh;
      const k = lamp.k;
      for (const tn of tents) if (tn.back) tentacle(ctx, tn.chain, tn.width * 0.9, 0.1 + 0.22 * k);

      const bell = new Path2D();
      bell.moveTo(cx - hw, my);
      bell.bezierCurveTo(cx - hw, my - hh * 0.8, cx - hw * 0.55, top, cx, top);
      bell.bezierCurveTo(cx + hw * 0.55, top, cx + hw, my - hh * 0.8, cx + hw, my);
      const span = (2 * hw) / LAPPETS;
      for (let i = 0; i < LAPPETS; i++) {
        const x0 = cx + hw - i * span;
        const depth = 8 * (1 - 0.35 * c) + 1.6 * nz(t * 0.9 + i * 1.7);
        bell.quadraticCurveTo(x0 - span / 2, my + depth * 1.9, x0 - span, my);
      }
      bell.closePath();
      litFill(ctx, bell, cx, my - hh * 0.45, hw * 1.05, lamp, BASE, LIT);

      // The thick jelly of the crown, catching light like glass.
      const crown = new Path2D();
      crown.moveTo(cx - hw * 0.86, my - hh * 0.3);
      crown.bezierCurveTo(cx - hw * 0.8, my - hh * 0.95, cx + hw * 0.8, my - hh * 0.95, cx + hw * 0.86, my - hh * 0.3);
      ctx.strokeStyle = rgba(FLESH, 0.05 + 0.16 * k);
      ctx.lineWidth = 5;
      ctx.stroke(crown);

      // Coronal groove and the radial pedalia below it.
      const gy = my - hh * 0.3;
      const groove = new Path2D();
      groove.moveTo(cx - hw * 0.93, gy + 2);
      groove.quadraticCurveTo(cx, gy - hh * 0.14, cx + hw * 0.93, gy + 2);
      ctx.strokeStyle = rgba(FLESH, 0.08 + 0.28 * k);
      ctx.lineWidth = 1;
      ctx.stroke(groove);
      ctx.beginPath();
      for (let i = 1; i < LAPPETS; i++) {
        const x = cx + hw - i * span;
        const u = (x - cx) / hw;
        ctx.moveTo(x, my - 1);
        ctx.lineTo(cx + u * hw * 0.9, gy - hh * 0.07 * (1 - u * u) + 2);
      }
      ctx.strokeStyle = rgba(FLESH, 0.04 + 0.12 * k);
      ctx.lineWidth = 0.7;
      ctx.stroke();

      // The stomach: a darker, redder heart in the crown.
      const st = new Path2D();
      const sy = top + hh * 0.36;
      st.moveTo(cx - 20, sy + 4);
      st.bezierCurveTo(cx - 18, sy - 9, cx + 18, sy - 9, cx + 20, sy + 4);
      st.bezierCurveTo(cx + 12, sy + 12, cx - 12, sy + 12, cx - 20, sy + 4);
      ctx.fillStyle = rgba([110, 14, 24], 0.35 + 0.45 * k);
      ctx.fill(st);

      rimLight(ctx, bell, cx, my - hh * 0.45, hw * 1.05, lamp, 1.25);
      for (const tn of tents) if (!tn.back) tentacle(ctx, tn.chain, tn.width, 0.16 + 0.34 * k);
      tentacle(ctx, long.chain, 2.1, 0.18 + 0.36 * k);
    },
    lights(ctx, glow, t, _lamp, now, still) {
      const blue = glow(BLUE);
      const at = now - deepState.alarmAt;
      const on = at >= 0 && at < ALARM_SECONDS;
      const p = on ? at / ALARM_SECONDS : 0;
      // Reduced motion: the rim simply lights up for the length of the display.
      const env = on ? (still ? 1 : Math.min(1, p / 0.08) * (1 - Math.max(0, (p - 0.72) / 0.28))) : 0;
      for (let i = 0; i < LAPPETS; i++) {
        const a = ((i + 0.5) / LAPPETS) * Math.PI * 2;
        const x = cx + hw * 0.95 * Math.cos(a);
        const y = my + 8 * Math.sin(a);
        stamp(ctx, blue, x, y, 7, 0.1 + 0.08 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.3)) + 0.45 * env);
      }
      if (!on || still) return;
      // The pinwheel: a comet of light running three times round the beating rim.
      const head = (1 - Math.pow(1 - p, 1.6)) * Math.PI * 6;
      for (let j = 0; j < 16; j++) {
        const a = head - j * 0.11;
        const x = cx + hw * 0.97 * Math.cos(a);
        const y = my + 9 * Math.sin(a);
        stamp(ctx, blue, x, y, 18 - j * 0.6, env * Math.pow(1 - j / 16, 1.6));
      }
      const hx = cx + hw * 0.97 * Math.cos(head);
      const hy = my + 9 * Math.sin(head);
      stamp(ctx, glow("235, 246, 255"), hx, hy, 7, env);
    },
    anchor: () => [cx - hw * 0.9, my + 6],
  };
}
