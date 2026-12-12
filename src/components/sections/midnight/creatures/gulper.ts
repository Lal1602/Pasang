import { type Creature, drawHorizontalWaveSprite, isSpriteReady, loadCreatureSprite, noise1, seeded, stamp } from "./kit";

const W = 460;
const H = 170;
const PINK = "232, 162, 182";
/** Measured tail photophore tip on /assets/creatures/gulper.png in 460x170 design units. */
const TAIL_X = 440.0;
const TAIL_Y = 66.5;

/**
 * Eurypharynx pelecanoides: a mouth with an eel attached. Rendered from a
 * deep-sea specimen sprite with an undulating wave running down its whip-like
 * tail, and a flickering pink photophore at its tip.
 */
export function createGulper(seed: number, lite: boolean): Creature {
  const sprite = loadCreatureSprite("/assets/creatures/gulper.png");
  const rand = seeded(seed);
  const nz = noise1(seed + 3);
  const s0 = rand() * 10;
  const slices = lite ? 18 : 30;
  let dx = 0;
  let dy = 0;
  let waveT = 0;

  /** Vertical swim wave along horizontal sprite coordinate u in [0, 1]. */
  const waveAt = (u: number, t: number) => {
    const tailU = Math.max(0, (u - 0.28) / 0.72);
    const amp = 0.8 + 11.5 * tailU * tailU;
    return amp * Math.sin(Math.PI * 2 * 1.15 * tailU - 2.1 * t + s0);
  };

  return {
    w: W,
    h: H,
    step(_dt, t) {
      dx = 5 * nz(t * 0.1 + s0);
      dy = 5 * Math.sin(t * 0.27 + s0);
      waveT = t;
    },
    body(ctx, lamp, t) {
      if (!isSpriteReady(sprite)) return;
      ctx.save();
      ctx.globalAlpha = 0.8 + 0.2 * lamp.k;
      ctx.translate(dx, dy);
      drawHorizontalWaveSprite(ctx, sprite, W, H, slices, (u) => waveAt(u, t));
      ctx.restore();
    },
    lights(ctx, glow, t) {
      const tx = TAIL_X + dx;
      const ty = TAIL_Y + dy + waveAt(TAIL_X / W, t);
      // Short, uneven bursts, like a signal nobody has decoded.
      const burst = Math.max(0, nz(t * 2.2 + s0)) ** 3 * 2.4;
      const a = 0.34 + 0.12 * Math.sin(t * 1.3) + burst;
      stamp(ctx, glow(PINK), tx, ty, 22 + burst * 10, a);
      stamp(ctx, glow("255, 232, 238"), tx, ty, 5.5, a * 0.85);
    },
    anchor: () => [92 + dx, 118 + dy + waveAt(92 / W, waveT)],
  };
}
