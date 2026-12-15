import { getPreloadedPasangAsset, loadAndDecodePasangAsset } from "@/lib/asset-preloader";
import { seeded } from "@/lib/math";

/**
 * Drawing and motion kit for the midnight animals. Everything is in an
 * animal's own design units; the canvas transform scales it to its box.
 */

/** The lantern as an animal sees it: position in its design units, and how strongly it is lit (0…1). */
export type Lamp = { x: number; y: number; k: number };
export type GlowFn = (rgb: string) => HTMLCanvasElement;

export type Creature = {
  /** Design size; the DOM box keeps this aspect ratio. */
  w: number;
  h: number;
  step(dt: number, t: number, lamp: Lamp): void;
  /** The animal itself; only seen where the lantern reaches. */
  body(ctx: CanvasRenderingContext2D, lamp: Lamp, t: number): void;
  /**
   * Its own light; drawn over the darkness. `now` is performance.now() in
   * seconds; `still` (reduced motion) asks for light without movement.
   */
  lights(ctx: CanvasRenderingContext2D, glow: GlowFn, t: number, lamp: Lamp, now: number, still: boolean): void;
  /** Where the caption's leader line touches the animal. */
  anchor(): [number, number];
};

export { seeded };

/** Smooth 1D value noise in [−1, 1]. */
export function noise1(seed: number) {
  const r = seeded(seed);
  const table = Float32Array.from({ length: 256 }, () => r() * 2 - 1);
  return (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const a = table[i & 255];
    const b = table[(i + 1) & 255];
    return a + (b - a) * f * f * (3 - 2 * f);
  };
}

export const rgba = (c: readonly number[], a: number) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;

/**
 * A verlet chain: node 0 is pinned to whatever it hangs from, the rest trail
 * behind with gravity, water drag and an optional force field.
 */
export class Chain {
  n: number;
  x: Float32Array;
  y: Float32Array;
  px: Float32Array;
  py: Float32Array;
  rest: number;

  constructor(n: number, rest: number) {
    this.n = n;
    this.rest = rest;
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
  }

  /** Lay the chain out straight from (x, y) along (dx, dy). */
  reset(x: number, y: number, dx: number, dy: number) {
    const d = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < this.n; i++) {
      this.x[i] = this.px[i] = x + (dx / d) * this.rest * i;
      this.y[i] = this.py[i] = y + (dy / d) * this.rest * i;
    }
  }

  pin(x: number, y: number) {
    this.x[0] = this.px[0] = x;
    this.y[0] = this.py[0] = y;
  }

  step(dt: number, ax: number, ay: number, drag: number, force: ((i: number) => readonly [number, number]) | null, iters = 3) {
    const { n, x, y, px, py } = this;
    const dt2 = dt * dt;
    for (let i = 1; i < n; i++) {
      const vx = (x[i] - px[i]) * drag;
      const vy = (y[i] - py[i]) * drag;
      px[i] = x[i];
      py[i] = y[i];
      let fx = ax;
      let fy = ay;
      if (force) {
        const f = force(i);
        fx += f[0];
        fy += f[1];
      }
      x[i] += vx + fx * dt2;
      y[i] += vy + fy * dt2;
    }
    const rest = this.rest;
    for (let it = 0; it < iters; it++) {
      for (let i = 1; i < n; i++) {
        const dx = x[i] - x[i - 1];
        const dy = y[i] - y[i - 1];
        const d = Math.hypot(dx, dy) || 1e-6;
        const diff = (d - rest) / d;
        if (i === 1) {
          x[i] -= dx * diff;
          y[i] -= dy * diff;
        } else {
          x[i] -= dx * diff * 0.5;
          y[i] -= dy * diff * 0.5;
          x[i - 1] += dx * diff * 0.5;
          y[i - 1] += dy * diff * 0.5;
        }
      }
    }
  }
}

const sx: number[] = [];
const sy: number[] = [];
/** Catmull-Rom resample, so short chains still read as smooth, living curves. */
export function smooth(xs: ArrayLike<number>, ys: ArrayLike<number>, n: number, sub = 3) {
  sx.length = 0;
  sy.length = 0;
  for (let i = 0; i < n - 1; i++) {
    const i0 = Math.max(0, i - 1);
    const i2 = Math.min(n - 1, i + 1);
    const i3 = Math.min(n - 1, i + 2);
    for (let s = 0; s < sub; s++) {
      const t = s / sub;
      const t2 = t * t;
      const t3 = t2 * t;
      const a = -0.5 * t3 + t2 - 0.5 * t;
      const b = 1.5 * t3 - 2.5 * t2 + 1;
      const c = -1.5 * t3 + 2 * t2 + 0.5 * t;
      const d = 0.5 * t3 - 0.5 * t2;
      sx.push(xs[i0] * a + xs[i] * b + xs[i2] * c + xs[i3] * d);
      sy.push(ys[i0] * a + ys[i] * b + ys[i2] * c + ys[i3] * d);
    }
  }
  sx.push(xs[n - 1]);
  sy.push(ys[n - 1]);
  return [sx, sy] as const;
}

/** A tapered, filled stroke through points; width w(u) at u = 0 (start) … 1 (end). */
export function ribbon(xs: ArrayLike<number>, ys: ArrayLike<number>, n: number, w: (u: number) => number) {
  const p = new Path2D();
  const lx: number[] = [];
  const ly: number[] = [];
  const rx: number[] = [];
  const ry: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    let tx = xs[b] - xs[a];
    let ty = ys[b] - ys[a];
    const d = Math.hypot(tx, ty) || 1;
    tx /= d;
    ty /= d;
    const hw = w(n > 1 ? i / (n - 1) : 0) / 2;
    lx.push(xs[i] - ty * hw);
    ly.push(ys[i] + tx * hw);
    rx.push(xs[i] + ty * hw);
    ry.push(ys[i] - tx * hw);
  }
  p.moveTo(lx[0], ly[0]);
  for (let i = 1; i < n; i++) p.lineTo(lx[i], ly[i]);
  for (let i = n - 1; i >= 0; i--) p.lineTo(rx[i], ry[i]);
  p.closePath();
  return p;
}

/** Unit vector from (cx, cy) toward the lamp. */
const toward = (cx: number, cy: number, lamp: Lamp) => {
  const dx = lamp.x - cx;
  const dy = lamp.y - cy;
  const d = Math.hypot(dx, dy) || 1;
  return [dx / d, dy / d] as const;
};

/** Warm lamp-white, for edges caught by the lantern. */
export const LAMP = [255, 236, 210] as const;

/**
 * Fill a body like a dark, translucent animal lit from one side: lighter and
 * truer in colour toward the lamp, falling to its dark base colour away from it.
 */
export function litFill(
  ctx: CanvasRenderingContext2D,
  path: Path2D,
  cx: number,
  cy: number,
  r: number,
  lamp: Lamp,
  base: readonly number[],
  lit: readonly number[],
) {
  const [ux, uy] = toward(cx, cy, lamp);
  const g = ctx.createRadialGradient(cx + ux * r * 0.55, cy + uy * r * 0.55, r * 0.05, cx, cy, r * 1.25);
  g.addColorStop(0, rgba(lit, base[3] + (lit[3] - base[3]) * lamp.k));
  g.addColorStop(0.55, rgba(base, base[3] + 0.12 * lamp.k));
  g.addColorStop(1, rgba(base, base[3]));
  ctx.fillStyle = g;
  ctx.fill(path);
}

/** The lantern catching an edge: bright on the side facing it, gone on the far side. */
export function rimLight(ctx: CanvasRenderingContext2D, path: Path2D, cx: number, cy: number, r: number, lamp: Lamp, width = 1.2, strength = 1) {
  const [ux, uy] = toward(cx, cy, lamp);
  const g = ctx.createLinearGradient(cx - ux * r, cy - uy * r, cx + ux * r, cy + uy * r);
  g.addColorStop(0, rgba(LAMP, 0.03));
  g.addColorStop(0.45, rgba(LAMP, 0.06 + 0.1 * lamp.k * strength));
  g.addColorStop(1, rgba(LAMP, (0.12 + 0.68 * lamp.k) * strength));
  ctx.strokeStyle = g;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.stroke(path);
}

/** A soft round light, rendered once per colour and stamped. */
export function makeGlow(rgb: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, `rgba(${rgb}, 1)`);
  r.addColorStop(0.18, `rgba(${rgb}, 0.55)`);
  r.addColorStop(0.45, `rgba(${rgb}, 0.14)`);
  r.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export function stamp(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, x: number, y: number, size: number, alpha: number) {
  if (alpha <= 0.004) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
}

/** A point on a quadratic curve. */
export const quad = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, t: number) => {
  const u = 1 - t;
  return [u * u * ax + 2 * u * t * bx + t * t * cx, u * u * ay + 2 * u * t * by + t * t * cy] as const;
};

/** Version counter incremented whenever a creature sprite finishes loading. */
let spriteVersion = 0;
export const getSpriteVersion = () => spriteVersion;

const spriteCache = new Map<string, HTMLImageElement>();

/** Reuses the splashscreen pre-decoded PNG specimen sprite (or lazily decodes it if called early). */
export function loadCreatureSprite(src: string): HTMLImageElement | null {
  if (typeof window === "undefined") return null;
  const preloaded = getPreloadedPasangAsset(src);
  if (preloaded) {
    spriteCache.set(src, preloaded);
    return preloaded;
  }
  let img = spriteCache.get(src);
  if (!img) {
    img = new Image();
    img.decoding = "async";
    spriteCache.set(src, img);
    void loadAndDecodePasangAsset(src).then((decoded) => {
      if (decoded) {
        spriteCache.set(src, decoded);
        spriteVersion++;
      }
    });
  }
  return spriteCache.get(src) ?? img;
}

export const isSpriteReady = (img: HTMLImageElement | null): img is HTMLImageElement =>
  Boolean(img && img.complete && img.naturalWidth > 0);

/**
 * Draws a horizontally-oriented creature sprite with subtle vertical wave deformation
 * along its body/tail (`u = 0` at left edge … `1` at right edge).
 */
export function drawHorizontalWaveSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  slices: number,
  offsetY: (u: number) => number,
) {
  const sw = img.naturalWidth;
  const sh = img.naturalHeight;
  const srcStep = sw / slices;
  const dstStep = w / slices;
  // Tiny overlap prevents subpixel seams between adjacent strips under fractional DPR.
  const overlap = 0.65;
  for (let i = 0; i < slices; i++) {
    const u = (i + 0.5) / slices;
    const dy = offsetY(u);
    const sx = i * srcStep;
    const dx = i * dstStep;
    const drawW = i < slices - 1 ? dstStep + overlap : dstStep;
    const sliceW = i < slices - 1 ? Math.min(sw - sx, srcStep + (overlap / w) * sw) : sw - sx;
    ctx.drawImage(img, sx, 0, sliceW, sh, dx, dy, drawW, h);
  }
}

/**
 * Draws a vertically-oriented creature sprite with horizontal current sway and vertical
 * contraction (`u = 0` at top … `1` at bottom).
 */
export function drawVerticalSwaySprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  slices: number,
  offsetX: (u: number) => number,
  mapY: (u: number) => number,
) {
  const sw = img.naturalWidth;
  const sh = img.naturalHeight;
  const srcStep = sh / slices;
  const overlap = 0.65;
  for (let i = 0; i < slices; i++) {
    const u0 = i / slices;
    const u1 = (i + 1) / slices;
    const um = (u0 + u1) * 0.5;
    const dx = offsetX(um);
    const y0 = mapY(u0);
    const y1 = mapY(u1);
    const sy = u0 * sh;
    const dstH = Math.max(0.5, y1 - y0);
    const drawH = i < slices - 1 ? dstH + overlap : dstH;
    const sliceH = i < slices - 1 ? Math.min(sh - sy, srcStep + (overlap / h) * sh) : sh - sy;
    ctx.drawImage(img, 0, sy, sw, sliceH, dx, y0, w, drawH);
  }
}

/** A curved, tapered spine (tooth, fin ray, filament) from a base point along an angle. */
export function spine(x: number, y: number, angle: number, len: number, bend: number, base: number) {
  const n = 5;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const a = angle + bend * u;
    xs.push(x + Math.cos(a) * len * u);
    ys.push(y + Math.sin(a) * len * u);
  }
  return ribbon(xs, ys, n, (u) => base * (1 - u) + 0.05);
}
