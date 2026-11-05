import { Chain, type Creature, noise1, rgba, ribbon, rimLight, seeded, smooth, stamp } from "./kit";

const W = 160;
const H = 420;
const GLASS = [206, 226, 232] as const;
const AMBER = [232, 174, 140] as const;
const PALE = "176, 222, 236";
const REST = 9.4;

/**
 * A siphonophore: a colony living as one animal. Glassy swimming bells pulse
 * in turn at the top; below them a long stem sways in the current, hung with
 * little clusters and trailing threads. Light runs down it in a wave, and it
 * pulls itself short when the lantern comes close.
 */
export function createSiphonophore(seed: number, lite: boolean): Creature {
  const rand = seeded(seed);
  const nz = noise1(seed + 13);
  const N = lite ? 22 : 34;
  const stem = new Chain(N, REST);
  const s0 = rand() * 10;
  const threads = Array.from({ length: N }, () => 7 + rand() * 9);
  let x = 80;
  let y = 34;
  let shrink = 1;
  let primed = false;

  const bell = (bx: number, by: number, w: number, h: number) => {
    const p = new Path2D();
    p.moveTo(bx - w / 2, by + h * 0.3);
    p.bezierCurveTo(bx - w / 2, by - h * 0.7, bx + w / 2, by - h * 0.7, bx + w / 2, by + h * 0.3);
    p.quadraticCurveTo(bx, by + h * 0.62, bx - w / 2, by + h * 0.3);
    return p;
  };

  return {
    w: W,
    h: H,
    step(dt, t, lamp) {
      x = 80 + 10 * nz(t * 0.11 + s0);
      y = 34 + 4 * Math.sin(t * 0.4 + s0);
      const mid = Math.floor(N / 2);
      const d = Math.hypot(lamp.x - stem.x[mid], lamp.y - stem.y[mid]);
      const goal = d < 150 ? 0.62 : 1;
      shrink += (goal - shrink) * (1 - Math.exp(-dt * (goal < shrink ? 3 : 0.5)));
      stem.rest = REST * shrink;
      if (!primed) stem.reset(x, y + 58, 0, 1);
      stem.pin(x, y + 58);
      stem.step(dt, 0, 9, 0.9, (i) => [12 * nz(t * 0.25 + i * 0.06 + s0) + 6 * Math.sin(t * 0.5 + i * 0.15), 0], 4);
      primed = true;
    },
    body(ctx, lamp, t) {
      const k = lamp.k;
      // Float and swimming bells, pulsing one after another.
      const float = new Path2D();
      float.ellipse(x, y - 6, 4.2, 7, 0, 0, Math.PI * 2);
      ctx.fillStyle = rgba(GLASS, 0.1 + 0.3 * k);
      ctx.fill(float);
      for (let i = 0; i < 4; i++) {
        const pulse = Math.max(0, Math.sin(t * 2.6 - i * 0.9));
        const side = i % 2 ? 6 : -6;
        const b = bell(x + side, y + 8 + i * 12, 22 * (1 - 0.12 * pulse), 14 * (1 + 0.06 * pulse));
        ctx.fillStyle = rgba(GLASS, 0.05 + 0.18 * k);
        ctx.fill(b);
        rimLight(ctx, b, x + side, y + 8 + i * 12, 12, lamp, 0.8, 0.9);
      }

      // The stem.
      const [sx, sy] = smooth(stem.x, stem.y, N, 3);
      ctx.fillStyle = rgba(GLASS, 0.14 + 0.4 * k);
      ctx.fill(ribbon(sx, sy, sx.length, (u) => 1.7 - u * 0.9));

      // Clusters on the stem, each trailing a pair of threads the way the water goes.
      for (let i = 2; i < N; i += 3) {
        const cx = stem.x[i];
        const cy = stem.y[i];
        const vx = stem.x[i] - stem.px[i];
        const drift = Math.max(-1, Math.min(1, -vx * 0.6));
        const bract = new Path2D();
        bract.ellipse(cx + 3, cy, 4.2, 2.6, 0.5, 0, Math.PI * 2);
        ctx.fillStyle = rgba(GLASS, 0.06 + 0.22 * k);
        ctx.fill(bract);
        ctx.fillStyle = rgba(AMBER, 0.08 + 0.34 * k);
        ctx.beginPath();
        ctx.ellipse(cx - 2, cy + 3, 1.8, 3, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rgba(GLASS, 0.05 + 0.22 * k);
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (const side of [-1, 1]) {
          const len = threads[i] * (side > 0 ? 1 : 0.8);
          ctx.moveTo(cx - 1, cy + 4);
          ctx.quadraticCurveTo(cx + side * 3 + drift * 6, cy + len * 0.6, cx + side * 2 + drift * 10, cy + len);
        }
        ctx.stroke();
      }
    },
    lights(ctx, glow, t) {
      const g = glow(PALE);
      for (let i = 2; i < N; i += 3) {
        const b = Math.pow(Math.max(0, Math.sin(Math.PI * 2 * (t * 0.55 - i * 0.045))), 6);
        stamp(ctx, g, stem.x[i], stem.y[i], 8 + 5 * b, 0.12 + 0.75 * b);
      }
    },
    anchor: () => [stem.x[stem.n - 3] - 4, stem.y[stem.n - 3]],
  };
}
