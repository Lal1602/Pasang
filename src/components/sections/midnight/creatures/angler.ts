import { Chain, type Creature, LAMP, litFill, noise1, quad, rgba, ribbon, rimLight, seeded, smooth, spine, stamp } from "./kit";

const W = 320;
const H = 220;
/** Velvet black with a brown cast, only brown where the lamp falls. */
const BASE = [16, 11, 10, 0.94] as const;
const LIT = [92, 66, 52, 0.94] as const;
const FIN = [96, 78, 66] as const;
const IVORY = [236, 226, 206] as const;
const AQUA = "200, 238, 228";
/** Body pivot, for breathing and the slow tilt. */
const PX = 150;
const PY = 110;
/** Where the rod grows from, in body space, and the pose it springs back toward. */
const ROD_BASE: readonly [number, number] = [112, 48];
const ROD_REST = Array.from({ length: 9 }, (_, i) => {
  const u = i / 8;
  return quad(112, 48, 92, 2, 58, 22, u);
});

/**
 * Melanocetus johnsonii, a female: a humped black body that breathes, fins
 * that flutter, a gape of glassy needle teeth. Her rod is a spring, so the
 * lure bobs with every move; it glows brighter when the lantern comes near,
 * and a few specks of plankton drift toward it.
 */
export function createAngler(seed: number, lite: boolean): Creature {
  const rand = seeded(seed);
  const nz = noise1(seed + 11);
  const s0 = rand() * 10;
  const upperTeeth = Array.from({ length: lite ? 5 : 7 }, () => 6 + rand() * 7);
  const lowerTeeth = Array.from({ length: lite ? 5 : 6 }, () => 9 + rand() * 8);
  const rod = new Chain(9, 6.4);
  const prey = Array.from({ length: 5 }, () => ({ a: rand() * 6.28, r: 14 + rand() * 18, s: 0.3 + rand() * 0.4 }));
  let dx = 0;
  let dy = 0;
  let tilt = 0;
  let breath = 1;
  let gape = 0;
  let near = 0;
  let primed = false;

  /** Body space → design space. */
  const out = (x: number, y: number): [number, number] => {
    const cs = Math.cos(tilt);
    const sn = Math.sin(tilt);
    const lx = (x - PX) * breath;
    const ly = (y - PY) * breath;
    return [PX + dx + lx * cs - ly * sn, PY + dy + lx * sn + ly * cs];
  };
  /** Design space → body space (for lighting inside the transformed body). */
  const into = (x: number, y: number): [number, number] => {
    const cs = Math.cos(-tilt);
    const sn = Math.sin(-tilt);
    const lx = x - PX - dx;
    const ly = y - PY - dy;
    return [PX + (lx * cs - ly * sn) / breath, PY + (lx * sn + ly * cs) / breath];
  };

  return {
    w: W,
    h: H,
    step(dt, t, lamp) {
      dx = 5 * nz(t * 0.08 + s0);
      dy = 4 * Math.sin(t * 0.29 + s0);
      tilt = 0.04 * Math.sin(t * 0.21 + s0);
      breath = 1 + 0.018 * Math.sin(t * 1.25);
      gape = 0.5 + 0.5 * Math.sin(t * 0.4 + s0);
      const [bx, by] = out(ROD_BASE[0], ROD_BASE[1]);
      if (!primed) rod.reset(bx, by, -0.4, -1);
      rod.pin(bx, by);
      rod.step(dt, 0, 6, 0.86, (i) => {
        const [tx, ty] = out(ROD_REST[i][0], ROD_REST[i][1]);
        return [(tx - rod.x[i]) * 60 + 6 * nz(t * 0.7 + i), (ty - rod.y[i]) * 60];
      }, 4);
      const ex = rod.x[8];
      const ey = rod.y[8];
      near += (Math.max(0, 1 - Math.hypot(lamp.x - ex, lamp.y - ey) / 160) - near) * (1 - Math.exp(-dt * 3));
      primed = true;
    },
    body(ctx, lamp, t) {
      const k = lamp.k;
      const [llx, lly] = into(lamp.x, lamp.y);
      const L = { x: llx, y: lly, k };
      const chin = 118 + gape * 10;

      ctx.save();
      ctx.translate(PX + dx, PY + dy);
      ctx.rotate(tilt);
      ctx.scale(breath, breath);
      ctx.translate(-PX, -PY);

      // Tail fin, fanned and waving lazily.
      const tail = new Path2D();
      tail.moveTo(250, 104);
      const w1 = 5 * Math.sin(t * 1.8 + s0);
      const w2 = 5 * Math.sin(t * 1.8 + s0 + 1.2);
      tail.quadraticCurveTo(272, 92, 294 + w1, 80 + w1);
      tail.quadraticCurveTo(286, 116, 298 + w2, 150 + w2);
      tail.quadraticCurveTo(272, 132, 252, 124);
      tail.closePath();
      ctx.fillStyle = rgba(FIN, 0.12 + 0.3 * k);
      ctx.fill(tail);
      ctx.strokeStyle = rgba(LAMP, 0.03 + 0.12 * k);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const u = i / 4;
        ctx.moveTo(254, 108 + u * 14);
        ctx.lineTo(292 + (u < 0.5 ? w1 : w2), 84 + u * 62);
      }
      ctx.stroke();

      // The body: humped back, heavy head, a lower jaw that juts past the snout.
      const body = new Path2D();
      body.moveTo(250, 104);
      body.bezierCurveTo(236, 70, 196, 38, 148, 41);
      body.bezierCurveTo(106, 43, 76, 58, 58, 84);
      body.quadraticCurveTo(82, 108, 112, 117);
      body.quadraticCurveTo(80, 128, 44, chin);
      body.bezierCurveTo(48, 150, 106, 172, 170, 166);
      body.bezierCurveTo(214, 162, 244, 146, 252, 124);
      body.closePath();
      litFill(ctx, body, 150, 104, 118, L, BASE, LIT);

      // Inside of the mouth.
      const mouth = new Path2D();
      mouth.moveTo(60, 86);
      mouth.quadraticCurveTo(82, 107, 110, 116);
      mouth.quadraticCurveTo(80, 126, 47, chin - 1);
      mouth.closePath();
      ctx.fillStyle = rgba([3, 2, 3], 0.85);
      ctx.fill(mouth);

      // Needle teeth, each its own length.
      ctx.fillStyle = rgba(IVORY, 0.2 + 0.55 * k);
      upperTeeth.forEach((len, i) => {
        const u = 0.08 + (i / upperTeeth.length) * 0.78;
        const [x, y] = quad(58, 84, 82, 108, 112, 117, u);
        // Down into the gape (the lip runs down-right, so the mouth lies below-left of it).
        ctx.fill(spine(x, y, 1.95 + u * 0.15, len * (1 - u * 0.4), -0.3, 1.7));
      });
      lowerTeeth.forEach((len, i) => {
        const u = 0.2 + (i / lowerTeeth.length) * 0.75;
        const [x, y] = quad(112, 117, 80, 128, 44, chin, u);
        ctx.fill(spine(x, y, -1.62 - u * 0.25, len * (0.6 + u * 0.4), 0.3, 2));
      });

      // Pectoral fin, fluttering.
      const fa = 2.1 + 0.25 * Math.sin(t * 2.4 + s0);
      const pec = new Path2D();
      pec.moveTo(176, 128);
      for (let i = 0; i <= 4; i++) {
        const a = fa + (i - 2) * 0.24;
        pec.lineTo(176 + Math.cos(a) * 24, 128 + Math.sin(a) * 24);
      }
      pec.closePath();
      ctx.fillStyle = rgba(FIN, 0.14 + 0.32 * k);
      ctx.fill(pec);

      // Small soft dorsal fin by the tail.
      ctx.fill(spine(226, 74, -1.9, 16, 0.5, 6));

      rimLight(ctx, body, 150, 104, 118, L, 1.3);

      // Eye: small, as in most of the deep.
      ctx.fillStyle = rgba([4, 3, 3], 0.95);
      ctx.beginPath();
      ctx.ellipse(100, 74, 3.6, 3.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba(LAMP, 0.15 + 0.6 * k);
      ctx.beginPath();
      ctx.arc(101.2, 72.8, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // The rod (in design space; it springs on its own).
      const [rx, ry] = smooth(rod.x, rod.y, rod.n, 3);
      const r = ribbon(rx, ry, rx.length, (u) => 2.6 * (1 - u) + 0.7);
      ctx.fillStyle = rgba(BASE, 0.95);
      ctx.fill(r);
      ctx.fillStyle = rgba(FIN, 0.1 + 0.4 * k);
      ctx.fill(r);
      const ex = rod.x[8];
      const ey = rod.y[8];
      const bulb = new Path2D();
      bulb.ellipse(ex, ey + 1, 4.6, 5.6, 0.2, 0, Math.PI * 2);
      ctx.fillStyle = rgba([210, 228, 220], 0.12 + 0.32 * k);
      ctx.fill(bulb);
      rimLight(ctx, bulb, ex, ey, 6, lamp, 0.8);
    },
    lights(ctx, glow, t) {
      const ex = rod.x[8];
      const ey = rod.y[8] + 1;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.1 + s0);
      const a = 0.5 + 0.22 * pulse + 0.3 * near;
      stamp(ctx, glow(AQUA), ex, ey, 30 + 8 * pulse + 10 * near, a);
      stamp(ctx, glow("246, 255, 250"), ex, ey, 6, a);
      // Plankton drawn to the light.
      const speck = glow("190, 230, 222");
      prey.forEach((p, i) => {
        const r = p.r * (0.65 + 0.35 * Math.sin(t * p.s + i));
        const a2 = p.a + t * p.s * 0.6;
        stamp(ctx, speck, ex + Math.cos(a2) * r, ey + Math.sin(a2) * r * 0.7, 4, 0.18 + 0.1 * near);
      });
    },
    anchor: () => out(236, 146),
  };
}
