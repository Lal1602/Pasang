import { ALARM_SECONDS, deepState } from "@/lib/deep";
import { type Creature, isSpriteReady, loadCreatureSprite, noise1, seeded, stamp } from "./kit";

const W = 240;
const H = 260;
const LAPPETS = 16;
const BLUE = "150, 200, 240";
/** Measured bell center & rim geometry on /assets/creatures/atolla.png in 240x260 design units. */
const BELL_CX = 123;
const BELL_RIM_Y = 128;
const BELL_HW = 92;

/**
 * Atolla wyvillei: a crown jelly rendered from a deep-sea specimen sprite
 * whose bell rhythmically contracts and rises on every beat. Startled, a blue
 * burglar-alarm pinwheel spins around its scalloped rim.
 */
export function createAtolla(seed: number): Creature {
  const sprite = loadCreatureSprite("/assets/creatures/atolla.png");
  const rand = seeded(seed);
  const nz = noise1(seed + 7);
  const period = 3.3 + rand() * 0.7;
  const phase0 = rand() * period;
  let lag = 0;
  let dx = 0;
  let dy = 0;
  let sx = 1;
  let sy = 1;
  let tilt = 0;

  const beat = (t: number) => {
    const f = (((t + phase0) / period) % 1 + 1) % 1;
    return f < 0.2 ? Math.sin((f / 0.2) * Math.PI * 0.5) : 0.5 + 0.5 * Math.cos((Math.PI * (f - 0.2)) / 0.8);
  };

  return {
    w: W,
    h: H,
    step(dt, t) {
      const c = beat(t);
      lag += (c - lag) * (1 - Math.exp(-dt * 2.2));
      dx = 6 * nz(t * 0.12);
      dy = 5 * Math.sin(t * 0.33 + seed) - 7 * lag;
      sx = 1 - 0.085 * c;
      sy = 1 + 0.055 * c;
      tilt = 0.03 * nz(t * 0.17 + seed);
    },
    body(ctx, lamp) {
      if (!isSpriteReady(sprite)) return;
      ctx.save();
      ctx.globalAlpha = 0.82 + 0.18 * lamp.k;
      ctx.translate(BELL_CX + dx, BELL_RIM_Y + dy);
      ctx.rotate(tilt);
      ctx.scale(sx, sy);
      ctx.translate(-BELL_CX, -BELL_RIM_Y);
      ctx.drawImage(sprite, 0, 0, W, H);
      ctx.restore();
    },
    lights(ctx, glow, t, _lamp, now, still) {
      const blue = glow(BLUE);
      const at = now - deepState.alarmAt;
      const on = at >= 0 && at < ALARM_SECONDS;
      const p = on ? at / ALARM_SECONDS : 0;
      const env = on ? (still ? 1 : Math.min(1, p / 0.08) * (1 - Math.max(0, (p - 0.72) / 0.28))) : 0;
      const cx = BELL_CX + dx;
      const my = BELL_RIM_Y + dy;
      const hw = BELL_HW * sx;
      for (let i = 0; i < LAPPETS; i++) {
        const a = ((i + 0.5) / LAPPETS) * Math.PI * 2;
        const x = cx + hw * 0.94 * Math.cos(a);
        const y = my + 12 * Math.sin(a);
        stamp(ctx, blue, x, y, 7, 0.09 + 0.07 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.3)) + 0.45 * env);
      }
      if (!on || still) return;
      // The pinwheel: a comet of light running three times round the beating rim.
      const head = (1 - Math.pow(1 - p, 1.6)) * Math.PI * 6;
      for (let j = 0; j < 16; j++) {
        const a = head - j * 0.11;
        const x = cx + hw * 0.96 * Math.cos(a);
        const y = my + 13 * Math.sin(a);
        stamp(ctx, blue, x, y, 18 - j * 0.6, env * Math.pow(1 - j / 16, 1.6));
      }
      const hx = cx + hw * 0.96 * Math.cos(head);
      const hy = my + 13 * Math.sin(head);
      stamp(ctx, glow("235, 246, 255"), hx, hy, 7, env);
    },
    anchor: () => [BELL_CX + dx - BELL_HW * sx * 0.88, BELL_RIM_Y + dy + 6],
  };
}
