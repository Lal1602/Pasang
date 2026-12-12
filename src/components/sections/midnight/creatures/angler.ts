import { type Creature, isSpriteReady, loadCreatureSprite, noise1, seeded, stamp } from "./kit";

const W = 320;
const H = 220;
const AQUA = "200, 238, 228";
/** Body pivot for breathing and slow tilt (design units). */
const PX = 160;
const PY = 110;
/** Measured lure bulb center on /assets/creatures/angler.png in 320x220 design units. */
const LURE_X = 27.3;
const LURE_Y = 86.0;

/**
 * Melanocetus johnsonii, a female: rendered from a deep-sea natural-history
 * specimen sprite that gently breathes, hovers, and tilts in the dark water.
 * Her bioluminescent lure glows brighter when the lantern comes near, and
 * specks of plankton drift around it.
 */
export function createAngler(seed: number): Creature {
  const sprite = loadCreatureSprite("/assets/creatures/angler.png");
  const rand = seeded(seed);
  const nz = noise1(seed + 11);
  const s0 = rand() * 10;
  const prey = Array.from({ length: 5 }, () => ({ a: rand() * 6.28, r: 14 + rand() * 18, s: 0.3 + rand() * 0.4 }));
  let dx = 0;
  let dy = 0;
  let tilt = 0;
  let breath = 1;
  let near = 0;

  /** Body space → design space. */
  const out = (x: number, y: number): [number, number] => {
    const cs = Math.cos(tilt);
    const sn = Math.sin(tilt);
    const lx = (x - PX) * breath;
    const ly = (y - PY) * breath;
    return [PX + dx + lx * cs - ly * sn, PY + dy + lx * sn + ly * cs];
  };

  return {
    w: W,
    h: H,
    step(dt, t, lamp) {
      dx = 5 * nz(t * 0.08 + s0);
      dy = 4 * Math.sin(t * 0.29 + s0);
      tilt = 0.036 * Math.sin(t * 0.21 + s0);
      breath = 1 + 0.016 * Math.sin(t * 1.25);
      const [ex, ey] = out(LURE_X, LURE_Y);
      near += (Math.max(0, 1 - Math.hypot(lamp.x - ex, lamp.y - ey) / 160) - near) * (1 - Math.exp(-dt * 3));
    },
    body(ctx, lamp) {
      if (!isSpriteReady(sprite)) return;
      ctx.save();
      ctx.globalAlpha = 0.78 + 0.22 * lamp.k;
      ctx.translate(PX + dx, PY + dy);
      ctx.rotate(tilt);
      ctx.scale(breath, breath);
      ctx.translate(-PX, -PY);
      ctx.drawImage(sprite, 0, 0, W, H);
      ctx.restore();
    },
    lights(ctx, glow, t) {
      const [ex, ey] = out(LURE_X, LURE_Y);
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.1 + s0);
      const a = 0.48 + 0.24 * pulse + 0.3 * near;
      stamp(ctx, glow(AQUA), ex, ey, 30 + 8 * pulse + 10 * near, a);
      stamp(ctx, glow("246, 255, 250"), ex, ey, 7, a);
      // Plankton drawn to the light.
      const speck = glow("190, 230, 222");
      prey.forEach((p, i) => {
        const r = p.r * (0.65 + 0.35 * Math.sin(t * p.s + i));
        const a2 = p.a + t * p.s * 0.6;
        stamp(ctx, speck, ex + Math.cos(a2) * r, ey + Math.sin(a2) * r * 0.7, 4, 0.18 + 0.1 * near);
      });
    },
    anchor: () => out(224, 152),
  };
}
