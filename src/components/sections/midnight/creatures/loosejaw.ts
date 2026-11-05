import { type Creature, LAMP, litFill, noise1, rgba, ribbon, rimLight, seeded, spine, stamp } from "./kit";

const W = 340;
const H = 150;
const BASE = [7, 9, 12, 0.92] as const;
const LIT = [58, 60, 66, 0.92] as const;
const BONE = [222, 214, 200] as const;
const RED = "219, 92, 72";
const SEA = "150, 214, 204";
/** How far the jaw hangs open at rest (radians). */
const OPEN = 0.42;

/**
 * Malacosteus niger: slender and black, swimming with a slow wave. Its long
 * lower jaw has no floor; now and then it snaps shut and drifts open again.
 * Under the eye, a red light, and ahead of it a faint red beam that almost
 * nothing else down here can see.
 */
export function createLoosejaw(seed: number, lite: boolean): Creature {
  const rand = seeded(seed);
  const nz = noise1(seed + 5);
  const N = lite ? 18 : 26;
  const xs = new Float32Array(N);
  const ys = new Float32Array(N);
  const s0 = rand() * 10;
  const fangs = Array.from({ length: 7 }, () => 6 + rand() * 6);
  let dy = 0;
  let gape = OPEN;
  let snapAt = 3 + rand() * 4;

  const widthAt = (u: number) => (u < 0.14 ? 12 + 3 * (u / 0.14) : 15 * (1 - Math.pow((u - 0.14) / 0.86, 1.25)) + 1.4);

  return {
    w: W,
    h: H,
    step(dt, t) {
      const dx = 6 * nz(t * 0.09 + s0);
      dy = 4 * Math.sin(t * 0.31 + s0);
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const amp = 0.8 + 9 * u * u;
        xs[i] = 80 + u * 242 + dx;
        ys[i] = 74 + dy + 6 * u * u + amp * Math.sin(Math.PI * 2 * 1.05 * u - 2.8 * t);
      }
      // A snap: shut in a blink, then a slow drift open.
      if (t > snapAt + 1.4) snapAt = t + 4 + rand() * 5;
      const since = t - snapAt;
      const goal = since >= 0 && since < 0.12 ? 0.04 : OPEN;
      gape += (goal - gape) * (1 - Math.exp(-dt * (goal < gape ? 30 : 2.2)));
    },
    body(ctx, lamp) {
      const k = lamp.k;
      const hx = xs[0];
      const hy = ys[0];

      // Fins far back, as in all its relatives: dorsal above, anal below, ray by ray.
      const fu = Math.round((N - 1) * 0.8);
      const fx = xs[fu];
      const fy = ys[fu];
      const half = widthAt(0.8) / 2;
      ctx.fillStyle = rgba([60, 62, 68], 0.16 + 0.3 * k);
      for (let i = 0; i < 4; i++) {
        ctx.fill(spine(fx - 10 + i * 5, fy - half, -1.95 + i * 0.12, 13 - i * 1.5, 0.3, 2.4));
        ctx.fill(spine(fx - 12 + i * 5, fy + half, 1.95 - i * 0.12, 14 - i * 1.5, -0.3, 2.4));
      }

      const body = ribbon(xs, ys, N, widthAt);
      litFill(ctx, body, hx + 90, hy, 120, lamp, BASE, LIT);
      rimLight(ctx, body, hx + 90, hy, 120, lamp, 1.1);

      // Tail: a small fork.
      const tx = xs[N - 1];
      const ty = ys[N - 1];
      ctx.fillStyle = rgba([50, 52, 58], 0.2 + 0.35 * k);
      ctx.fill(spine(tx, ty, -0.55, 16, 0.2, 3.2));
      ctx.fill(spine(tx, ty, 0.55, 16, -0.2, 3.2));

      // Head and jaws. Upper jaw runs to the snout; the lower hangs from its hinge, floorless.
      const upper = spine(hx - 4, hy - 4, Math.PI + 0.1, 56, -0.08, 5.5);
      const lowLen = 64;
      const lowA = Math.PI - 0.05 - gape;
      const hingeX = hx + 2;
      const hingeY = hy + 6;
      // Angles are screen-space (y down): a little under pi points left and slightly down.
      const lower = spine(hingeX, hingeY, lowA, lowLen, -0.1, 4);
      ctx.fillStyle = rgba(BASE, 0.9);
      ctx.fill(upper);
      ctx.fill(lower);
      ctx.fillStyle = rgba(BONE, 0.06 + 0.22 * k);
      ctx.fill(upper);
      ctx.fill(lower);
      rimLight(ctx, upper, hx - 30, hy - 6, 40, lamp, 0.9);
      rimLight(ctx, lower, hx - 30, hy + 20, 44, lamp, 0.9);

      // Fangs: a few long ones near the tips, curving inward.
      const lowTipX = hingeX + Math.cos(lowA) * lowLen;
      const lowTipY = hingeY + Math.sin(lowA) * lowLen;
      ctx.fillStyle = rgba(BONE, 0.2 + 0.5 * k);
      for (let i = 0; i < 4; i++) {
        const u = 0.55 + i * 0.13;
        const bx = hingeX + (lowTipX - hingeX) * u;
        const by = hingeY + (lowTipY - hingeY) * u;
        ctx.fill(spine(bx, by, -Math.PI / 2 - 0.25 - gape * 0.4, fangs[i], 0.35, 1.6));
      }
      for (let i = 0; i < 3; i++) {
        const bx = hx - 20 - i * 12;
        const by = hy - 3 + i * 0.5;
        ctx.fill(spine(bx, by, Math.PI / 2 + 0.2, fangs[4 + i], -0.3, 1.5));
      }

      // Eye, and the dark red organ beneath it.
      const ex = hx - 12;
      const ey = hy - 8;
      ctx.fillStyle = rgba([4, 5, 7], 0.95);
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.4, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba(LAMP, 0.15 + 0.65 * k);
      ctx.beginPath();
      ctx.arc(ex + 1, ey - 1, 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba([96, 22, 20], 0.5 + 0.4 * k);
      ctx.beginPath();
      ctx.ellipse(ex - 3, ey + 11, 7, 3.4, -0.08, 0, Math.PI * 2);
      ctx.fill();
    },
    lights(ctx, glow, t) {
      const hx = xs[0];
      const hy = ys[0];
      const ox = hx - 15;
      const oy = hy + 3;
      const breath = 0.5 + 0.5 * Math.sin(t * 0.9 + s0);
      // Its searchlight: red, which the rest of the deep is nearly blind to.
      const beam = ctx.createRadialGradient(ox, oy, 4, ox, oy, 220);
      beam.addColorStop(0, `rgba(${RED}, ${0.08 + 0.03 * breath})`);
      beam.addColorStop(1, `rgba(${RED}, 0)`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 3);
      ctx.lineTo(ox - 230, oy - 70);
      ctx.quadraticCurveTo(ox - 250, oy + 10, ox - 230, oy + 86);
      ctx.closePath();
      ctx.fill();
      stamp(ctx, glow(RED), ox, oy, 26 + 4 * breath, 0.55 + 0.25 * breath);
      stamp(ctx, glow("255, 214, 200"), ox, oy, 5, 0.5);
      stamp(ctx, glow(SEA), hx + 6, hy - 9, 11, 0.45 + 0.2 * Math.sin(t * 1.4 + 1));
    },
    anchor: () => [xs[0] - 26, ys[0] + 22],
  };
}
