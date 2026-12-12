import { type Creature, drawHorizontalWaveSprite, isSpriteReady, loadCreatureSprite, noise1, seeded, stamp } from "./kit";

const W = 340;
const H = 150;
const RED = "219, 92, 72";
const SEA = "150, 214, 204";
/** Measured crimson suborbital photophore on /assets/creatures/loosejaw.png in 340x150 design units. */
const ORGAN_X = 50.3;
const ORGAN_Y = 64.7;

/**
 * Malacosteus niger: slender and black, swimming with a slow undulating wave.
 * Under its eye sits a red photophore organ casting a faint crimson searchlight
 * beam that almost nothing else in the deep sea can see.
 */
export function createLoosejaw(seed: number, lite: boolean): Creature {
  const sprite = loadCreatureSprite("/assets/creatures/loosejaw.png");
  const rand = seeded(seed);
  const nz = noise1(seed + 5);
  const s0 = rand() * 10;
  const slices = lite ? 16 : 26;
  let dx = 0;
  let dy = 0;
  let waveT = 0;

  const waveAt = (u: number, t: number) => {
    const bodyU = Math.max(0, (u - 0.24) / 0.76);
    const amp = 0.5 + 7.5 * bodyU * bodyU;
    return amp * Math.sin(Math.PI * 2 * 1.05 * bodyU - 2.6 * t + s0);
  };

  return {
    w: W,
    h: H,
    step(_dt, t) {
      dx = 6 * nz(t * 0.09 + s0);
      dy = 4 * Math.sin(t * 0.31 + s0);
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
      const ox = ORGAN_X + dx;
      const oy = ORGAN_Y + dy;
      const breath = 0.5 + 0.5 * Math.sin(t * 0.9 + s0);
      // Its searchlight: red, which the rest of the deep is nearly blind to.
      const beam = ctx.createRadialGradient(ox, oy, 4, ox, oy, 220);
      beam.addColorStop(0, `rgba(${RED}, ${0.09 + 0.03 * breath})`);
      beam.addColorStop(1, `rgba(${RED}, 0)`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 3);
      ctx.lineTo(ox - 230, oy - 70);
      ctx.quadraticCurveTo(ox - 250, oy + 10, ox - 230, oy + 86);
      ctx.closePath();
      ctx.fill();
      stamp(ctx, glow(RED), ox, oy, 24 + 4 * breath, 0.55 + 0.25 * breath);
      stamp(ctx, glow("255, 214, 200"), ox, oy, 5, 0.5);
      stamp(ctx, glow(SEA), ox + 8, oy - 13, 10, 0.42 + 0.2 * Math.sin(t * 1.4 + 1));
    },
    anchor: () => [42 + dx, 108 + dy + waveAt(42 / W, waveT)],
  };
}
