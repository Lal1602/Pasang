import { type Creature, drawVerticalSwaySprite, isSpriteReady, loadCreatureSprite, noise1, seeded, stamp } from "./kit";

const W = 160;
const H = 420;
const PALE = "176, 222, 236";
/** Measured stem centerline coordinates on /assets/creatures/siphonophore.png in 160x420 design units. */
const STEM_PTS: readonly (readonly [number, number])[] = [
  [80.7, 117.7],
  [77.0, 146.0],
  [89.2, 174.7],
  [70.7, 203.3],
  [87.3, 232.0],
  [72.7, 260.3],
  [83.6, 289.0],
  [81.1, 317.7],
  [78.1, 346.0],
  [79.5, 374.7],
];

/**
 * A siphonophore: a colonial animal rendered from a crystalline deep-sea
 * specimen sprite. It sways gently in the current, pulls itself shorter when
 * the lantern comes close, and ripples with a travelling wave of pale light.
 */
export function createSiphonophore(seed: number, lite: boolean): Creature {
  const sprite = loadCreatureSprite("/assets/creatures/siphonophore.png");
  const rand = seeded(seed);
  const nz = noise1(seed + 13);
  const s0 = rand() * 10;
  const slices = lite ? 18 : 28;
  let baseX = 0;
  let baseY = 0;
  let shrink = 1;
  let lastT = 0;

  /** Horizontal current sway as a function of vertical coordinate u in [0, 1]. */
  const swayX = (u: number, t: number) => {
    const stemU = Math.max(0, (u - 0.18) / 0.82);
    return baseX + (9 * nz(t * 0.25 + stemU * 1.8 + s0) + 5.5 * Math.sin(t * 0.65 + stemU * 4.2)) * stemU;
  };

  /** Vertical mapping: top swimming bells stay near top; stem contracts upward under lantern. */
  const mapY = (u: number) => {
    const pivot = 0.24;
    if (u <= pivot) return baseY + u * H;
    return baseY + (pivot + (u - pivot) * shrink) * H;
  };

  return {
    w: W,
    h: H,
    step(dt, t, lamp) {
      baseX = 8 * nz(t * 0.11 + s0);
      baseY = 4 * Math.sin(t * 0.4 + s0);
      lastT = t;
      const midU = 0.56;
      const midX = 80 + swayX(midU, t);
      const midY = mapY(midU);
      const d = Math.hypot(lamp.x - midX, lamp.y - midY);
      const goal = d < 150 ? 0.72 : 1;
      shrink += (goal - shrink) * (1 - Math.exp(-dt * (goal < shrink ? 3 : 0.6)));
    },
    body(ctx, lamp, t) {
      if (!isSpriteReady(sprite)) return;
      ctx.save();
      ctx.globalAlpha = 0.84 + 0.16 * lamp.k;
      drawVerticalSwaySprite(ctx, sprite, W, H, slices, (u) => swayX(u, t), mapY);
      ctx.restore();
    },
    lights(ctx, glow, t) {
      const g = glow(PALE);
      for (let i = 0; i < STEM_PTS.length; i++) {
        const [px, py] = STEM_PTS[i];
        const u = py / H;
        const x = px + swayX(u, t);
        const y = mapY(u);
        const b = Math.pow(Math.max(0, Math.sin(Math.PI * 2 * (t * 0.55 - i * 0.11))), 6);
        stamp(ctx, g, x, y, 9 + 6 * b, 0.12 + 0.75 * b);
      }
    },
    anchor: () => {
      const [px, py] = STEM_PTS[STEM_PTS.length - 1];
      const u = py / H;
      return [px + swayX(u, lastT) - 4, mapY(u)];
    },
  };
}
