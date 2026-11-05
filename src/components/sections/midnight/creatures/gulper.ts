import { type Creature, LAMP, litFill, noise1, quad, rgba, ribbon, rimLight, seeded, stamp } from "./kit";

const W = 460;
const H = 170;
const BASE = [10, 13, 17, 0.9] as const;
const LIT = [72, 74, 82, 0.92] as const;
const POUCH = [24, 26, 33] as const;
const BONE = [214, 210, 200] as const;
const PINK = "232, 162, 182";

/**
 * Eurypharynx pelecanoides: a mouth with an eel attached. The jaws open and
 * close slowly, gaping wider when the lantern comes close; a wave runs down a
 * body that thins to a whip, and the pink light at its tip flickers.
 */
export function createGulper(seed: number, lite: boolean): Creature {
  const rand = seeded(seed);
  const nz = noise1(seed + 3);
  const N = lite ? 28 : 40;
  const xs = new Float32Array(N);
  const ys = new Float32Array(N);
  const s0 = rand() * 10;
  let gape = 0.4;
  let hx = 150;
  let hy = 76;

  return {
    w: W,
    h: H,
    step(dt, t, lamp) {
      const dx = 5 * nz(t * 0.1 + s0);
      const dy = 6 * Math.sin(t * 0.27 + s0);
      hx = 150 + dx;
      hy = 76 + dy;
      const near = Math.max(0, 1 - Math.hypot(lamp.x - hx + 60, lamp.y - hy) / 170);
      const goal = 0.34 + 0.14 * (0.5 + 0.5 * Math.sin(t * 0.55 + s0)) + 0.2 * near;
      gape += (goal - gape) * (1 - Math.exp(-dt * 2.4));
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const amp = 1.5 + 20 * u * u;
        xs[i] = hx + 12 + u * 280;
        ys[i] = hy + 34 * u * u + amp * Math.sin(Math.PI * 2 * 1.25 * u - 2.1 * t);
      }
    },
    body(ctx, lamp) {
      const k = lamp.k;
      // The mouth: thin jaw bones along the top and bottom of a great stretchy sac,
      // its open edge bulging forward like a scoop.
      const ux = hx - 118;
      const uy = hy - 20 - gape * 10;
      const lx = hx - 108;
      const ly = hy + 12 + gape * 64;
      const front = Math.min(ux, lx) - 22 - gape * 14;

      const sac = new Path2D();
      sac.moveTo(hx + 2, hy - 3);
      sac.quadraticCurveTo(hx - 56, hy - 26 - gape * 8, ux, uy);
      sac.quadraticCurveTo(front, (uy + ly) / 2, lx, ly);
      sac.quadraticCurveTo(hx - 38, ly + 16, hx + 4, hy + 11);
      sac.closePath();
      litFill(ctx, sac, hx - 52, hy + 10, 82, lamp, [POUCH[0], POUCH[1], POUCH[2], 0.5], [108, 102, 108, 0.62]);

      // Folds in the membrane, fanning from the hinge toward the opening.
      ctx.strokeStyle = rgba(LAMP, 0.02 + 0.1 * k);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let i = 1; i <= 3; i++) {
        const u = i / 4;
        const [ex, ey] = quad(ux, uy, front, (uy + ly) / 2, lx, ly, u);
        ctx.moveTo(hx - 6, hy + 4);
        ctx.quadraticCurveTo((hx + ex) / 2, (hy + ey) / 2 + 6, ex + 6, ey);
      }
      ctx.stroke();

      const upper: number[][] = [[], []];
      const lower: number[][] = [[], []];
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        const [ax, ay] = quad(hx + 2, hy - 3, hx - 56, hy - 26 - gape * 8, ux, uy, u);
        upper[0].push(ax);
        upper[1].push(ay);
        const [bx, by] = quad(hx + 4, hy + 11, hx - 38, ly + 16, lx, ly, u);
        lower[0].push(bx);
        lower[1].push(by);
      }
      ctx.fillStyle = rgba(BONE, 0.12 + 0.34 * k);
      ctx.fill(ribbon(upper[0], upper[1], 9, (u) => 3.4 * (1 - u) + 0.7));
      ctx.fill(ribbon(lower[0], lower[1], 9, (u) => 2.8 * (1 - u) + 0.6));
      rimLight(ctx, sac, hx - 52, hy + 10, 82, lamp, 1, 0.85);

      // A small skull where the jaws meet the body.
      const skull = new Path2D();
      skull.ellipse(hx + 9, hy + 3, 15, 11.5, -0.08, 0, Math.PI * 2);
      litFill(ctx, skull, hx + 9, hy + 3, 16, lamp, BASE, LIT);
      rimLight(ctx, skull, hx + 9, hy + 3, 16, lamp, 0.9, 0.7);

      // Body: thick behind the head, a whip by the tail.
      const body = ribbon(xs, ys, N, (u) => 13 * Math.pow(1 - u, 0.9) * Math.min(1, 0.55 + u * 9) + 1);
      litFill(ctx, body, hx + 70, hy + 14, 110, lamp, BASE, LIT);
      rimLight(ctx, body, hx + 70, hy + 14, 110, lamp, 1.1);

      // A faint dorsal fringe along the first two-thirds.
      ctx.beginPath();
      for (let i = 2; i < N * 0.7; i += 2) {
        const a = Math.atan2(ys[i + 1] - ys[i - 1], xs[i + 1] - xs[i - 1]) - Math.PI / 2;
        const half = (13 * Math.pow(1 - i / (N - 1), 0.9) + 1) / 2;
        const bx = xs[i] + Math.cos(a) * half;
        const by = ys[i] + Math.sin(a) * half;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - 0.5) * 4, by + Math.sin(a - 0.5) * 4);
      }
      ctx.strokeStyle = rgba(LAMP, 0.03 + 0.14 * k);
      ctx.lineWidth = 0.6;
      ctx.stroke();

      // A tiny eye near the tip of the snout.
      ctx.fillStyle = rgba([6, 8, 10], 0.9);
      ctx.beginPath();
      ctx.ellipse(ux + 14, uy + 4, 2.1, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba(LAMP, 0.15 + 0.6 * k);
      ctx.beginPath();
      ctx.arc(ux + 14.6, uy + 3.4, 0.6, 0, Math.PI * 2);
      ctx.fill();
    },
    lights(ctx, glow, t) {
      const n = N - 1;
      // Short, uneven bursts, like a signal nobody has decoded.
      const burst = Math.max(0, nz(t * 2.2 + s0)) ** 3 * 2.4;
      const a = 0.32 + 0.12 * Math.sin(t * 1.3) + burst;
      stamp(ctx, glow(PINK), xs[n], ys[n], 22 + burst * 10, a);
      stamp(ctx, glow("255, 232, 238"), xs[n], ys[n], 5, a * 0.8);
    },
    anchor: () => [hx - 70, hy + 30 + gape * 52],
  };
}
