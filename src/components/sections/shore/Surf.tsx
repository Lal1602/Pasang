"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import { byTier, env, initEnv } from "@/lib/env";
import { clamp, hexToRgb, seeded, smoothstep } from "@/lib/math";
import { trackRect } from "@/lib/rect";
import { surf } from "@/lib/surf";
import { tideHeightNow } from "@/lib/tide-lapse";
import { tickWhileVisible } from "@/lib/ticker";

/** Seconds: once a wave reaches the still water it runs up the sand, hangs, slides back. */
const UP = 2.3;
const STAND = 0.4;
const BACK = 3.1;
/** How long the dark wet band takes to dry. */
const DRY = 6;
const LOBE = 190;
const RIP = 46;
const CAUSTIC = 192;
/** Water moves slowly; 30 frames a second is plenty and halves the fill work. */
const FRAME = 1 / 30;

/**
 * Bake a tile at the size it is drawn, optionally turned a quarter (still
 * tileable), so the pattern only ever needs a whole-pixel offset: no per-pixel
 * scaling or rotation while filling.
 */
function bake(tile: HTMLCanvasElement, scale: number, turn: boolean) {
  const n = Math.round(tile.width * scale);
  const cv = document.createElement("canvas");
  cv.width = cv.height = n;
  const g = cv.getContext("2d")!;
  if (turn) {
    g.translate(n, 0);
    g.rotate(Math.PI / 2);
  }
  g.drawImage(tile, 0, 0, n, n);
  return cv;
}

type Wave = {
  born: number;
  reach: number;
  /** How far offshore it starts, px, and how long it takes to come in, s. */
  dist: number;
  travel: number;
  lobes: Float32Array;
  ripple: Float32Array;
  drift: number;
  dash: number[];
  /** Uneven gaps, so bubbles never read as a dotted line. */
  bubbles: number[];
  edge: Float32Array;
  /** The high-water line, frozen when the wave stops; foam residue and the wet mark live on it. */
  mark: Float32Array | null;
};
type Wet = { line: Float32Array; at: number };

const sample = (arr: Float32Array, u: number) => {
  const n = arr.length;
  const i = Math.floor(u);
  const f = u - i;
  const s = f * f * (3 - 2 * f);
  const a = arr[((i % n) + n) % n];
  const b = arr[(((i + 1) % n) + n) % n];
  return a + (b - a) * s;
};

/** Tileable lace of foam: soft white blobs with holes punched through. */
function foamTile(rand: () => number) {
  const w = 220;
  const h = 120;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d")!;
  const blob = (x: number, y: number, r: number, a: number) => {
    g.globalAlpha = a;
    for (const ox of [-w, 0, w])
      for (const oy of [-h, 0, h]) {
        g.beginPath();
        g.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        g.fill();
      }
  };
  g.fillStyle = "#fff";
  for (let i = 0; i < 460; i++) blob(rand() * w, rand() * h, 1 + rand() * 5.5, 0.25 + rand() * 0.6);
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 80; i++) blob(rand() * w, rand() * h, 1.5 + rand() * 4, 0.7 + rand() * 0.3);
  return cv;
}

/**
 * Tileable caustics — the net of light sunlight draws on shallow sand — built
 * a few rows at a time on idle so it never blocks a frame.
 */
function causticTile(rand: () => number, done: (tile: HTMLCanvasElement) => void) {
  const n = CAUSTIC;
  const pts = Array.from({ length: 22 }, () => [rand() * n, rand() * n]);
  const img = new ImageData(n, n);
  const width = n * 0.022;
  // A periodic warp bends the cell walls into the curved threads real caustics have.
  const warp = n * 0.04;
  const p1 = rand() * 6.28;
  const p2 = rand() * 6.28;
  const tau = (Math.PI * 2) / n;
  let y = 0;
  let job = 0;
  const step = (deadline?: IdleDeadline) => {
    const until = performance.now() + (deadline && !deadline.didTimeout ? Math.max(deadline.timeRemaining() - 1, 3) : 5);
    while (y < n && performance.now() < until) {
      for (let x = 0; x < n; x++) {
        let f1 = 1e9;
        let f2 = 1e9;
        const wx = x + warp * Math.sin(y * tau * 2 + p1);
        const wy = y + warp * Math.sin(x * tau * 2 + p2);
        for (const [px, py] of pts) {
          let dx = Math.abs(wx - px) % n;
          let dy = Math.abs(wy - py) % n;
          if (dx > n / 2) dx = n - dx;
          if (dy > n / 2) dy = n - dy;
          const d = dx * dx + dy * dy;
          if (d < f1) {
            f2 = f1;
            f1 = d;
          } else if (d < f2) f2 = d;
        }
        const v = Math.max(0, 1 - (Math.sqrt(f2) - Math.sqrt(f1)) / width);
        const o = (y * n + x) * 4;
        img.data[o] = img.data[o + 1] = img.data[o + 2] = 255;
        img.data[o + 3] = Math.pow(v, 1.6) * 255;
      }
      y++;
    }
    if (y < n) job = schedule(step);
    else {
      const cv = document.createElement("canvas");
      cv.width = cv.height = n;
      cv.getContext("2d")!.putImageData(img, 0, 0);
      done(cv);
    }
  };
  const schedule = (fn: (d?: IdleDeadline) => void) =>
    window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 200 }) : window.setTimeout(fn, 16);
  job = schedule(step);
  return () => (window.cancelIdleCallback ? window.cancelIdleCallback(job) : window.clearTimeout(job));
}

/**
 * The shore seen from above, as one body of water whose level is set by the
 * tide. Its colour follows a smooth depth curve — deep teal along the seam,
 * light turquoise over the shelf, clear and warm at the waterline — over a
 * seabed of sand bars and seagrass that never repeats, with caustics only
 * where it is shallow; the only hard edge is where water meets sand.
 * Swells come in from offshore, break as the water shoals, roll in as
 * whitewater and run up the beach: a lobed sheet with foam at its edge, a
 * pause, the backwash stranding foam and leaving wet sand that slowly dries.
 *
 * The canvases sit in the page and scroll with it natively, so the water can
 * never lag the copy. Each frame redraws only the band of beach in view (plus
 * an overscan margin): the water body at a fraction of the pixels, foam and
 * lines crisp on top, at 30 fps, and only while the shore is on screen.
 */
export function Surf() {
  const host = useRef<HTMLDivElement>(null);
  const water = useRef<HTMLCanvasElement>(null);
  const detail = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    initEnv();
    const el = host.current;
    const section = el?.parentElement;
    const lo = water.current;
    const c = detail.current;
    const lctx = lo?.getContext("2d");
    const ctx = c?.getContext("2d");
    if (!el || !section || !lo || !c || !lctx || !ctx) return;
    // Seabed and caustics are drawn here first, masked by depth, then laid over the water.
    const light = document.createElement("canvas");
    const cctx = light.getContext("2d");
    if (!cctx) return;

    const rand = seeded(7);
    const seaTop = getComputedStyle(document.documentElement).getPropertyValue("--color-surf").trim() || "#2c7c82";
    // The zone above ends in this colour; the sea's wavy top edge is drawn in it here, on the
    // same canvas as the water, so the two can never disagree by a shade.
    const above = document.getElementById("pull");
    const paper = (above && getComputedStyle(above).backgroundColor) || "#f3ece0";
    /** The soft water body renders at a fraction of the pixels; detail stays sharp. */
    const loScale = byTier(0.6, 0.5, 0.5);
    const foam = ctx.createPattern(foamTile(rand), "repeat");
    let caustic: CanvasPattern | null = null;
    let caustic2: CanvasPattern | null = null;
    const stopCaustic = causticTile(rand, (tile) => {
      caustic = cctx.createPattern(bake(tile, 1.15 * loScale, false), "repeat");
      // A second, larger, quarter-turned net on capable devices only.
      if (env.tier === "high") caustic2 = cctx.createPattern(bake(tile, 1.6 * loScale, true), "repeat");
    });
    let bed: HTMLCanvasElement | null = null;

    let w = 0;
    let vh = 0;
    let H = 0;
    let shore = 0;
    let floodMax = 0;
    let swashMax = 0;
    let dpr = 1;
    let step = 12;
    let cols = 0;
    let still = new Float32Array(0);
    let shoreline = new Float32Array(0);
    let wetTop = new Float32Array(0);
    let stillLobes = new Float32Array(0);
    let sparkles: { x: number; y: number; ph: number; f: number }[] = [];

    const waves: Wave[] = [];
    const wets: Wet[] = [];
    let nextAt = 0;
    let count = 0;
    /** Where the still water stands, from the tide (eased so the lapse glides). */
    let level = -1;

    /** The section in document space, so the visible band needs no layout reads. */
    const box = trackRect(section);

    /** Where the tide sends the still-water line: just below the seam at low water, near the tide pool at high. */
    const levelFor = (tide: number) => shore + Math.pow(clamp(tide), 1.15) * (floodMax - shore);

    const makeWave = (born: number): Wave => {
      count++;
      // Every fourth one is a set wave: it starts further out and runs further up.
      const set = count % 4 === 0 ? 1.3 : 1;
      const dist = clamp(level * 0.92, 130, 660) * (0.85 + rand() * 0.15);
      return {
        born,
        dist,
        travel: dist / (150 + rand() * 40),
        reach: Math.min(swashMax * (0.45 + rand() * 0.45) * set, swashMax * 1.3),
        lobes: Float32Array.from({ length: Math.ceil(w / LOBE) + 3 }, () => rand() * 2 - 1),
        ripple: Float32Array.from({ length: Math.ceil(w / RIP) + 3 }, () => rand() * 2 - 1),
        drift: (rand() - 0.5) * 0.12,
        dash: [2 + rand() * 6, 3 + rand() * 5, 8 + rand() * 14, 4 + rand() * 6],
        bubbles: [0.1, 3 + rand() * 4, 0.1, 7 + rand() * 9, 0.1, 4 + rand() * 5, 0.1, 11 + rand() * 12],
        edge: new Float32Array(cols),
        mark: null,
      };
    };

    /** Sand bars and seagrass in section space, generated once per size: never tiled, never repeating. */
    const makeBed = () => {
      const cv = document.createElement("canvas");
      cv.width = lo.width;
      cv.height = lo.height;
      const g = cv.getContext("2d")!;
      g.setTransform(loScale, 0, 0, loScale, 0, 0);
      const n = clamp(Math.round((w * H) / 45000), 18, 70);
      for (let i = 0; i < n; i++) {
        const x = rand() * w;
        const y = rand() * H;
        const r = 30 + rand() * 80;
        const stretch = 1.6 + rand() * 1.8;
        const grass = rand() > 0.38;
        g.save();
        g.translate(x, y);
        g.scale(stretch, 1);
        const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
        grad.addColorStop(0, grass ? "rgba(16,66,66,0.34)" : "rgba(255,246,226,0.36)");
        grad.addColorStop(1, grass ? "rgba(16,66,66,0)" : "rgba(255,246,226,0)");
        g.fillStyle = grad;
        g.fillRect(-r, -r, r * 2, r * 2);
        g.restore();
      }
      return cv;
    };

    /** Height-only changes: re-read where the tide pool is; keep every wave, mark and the level. */
    const remeasure = () => {
      const sBox = section.getBoundingClientRect();
      const pool = section.querySelector<HTMLElement>("[data-pool]");
      const poolTop = pool ? pool.getBoundingClientRect().top - sBox.top : sBox.height * 0.55;
      floodMax = Math.max(shore + 40, poolTop - 150);
      const nextH = Math.round(Math.min(sBox.height, floodMax + swashMax * 1.6 + 80));
      if (nextH !== H) {
        H = nextH;
        el.style.height = `${H}px`;
        c.height = Math.round(H * dpr);
        lo.height = light.height = Math.round(H * loScale);
        bed = makeBed();
        drawnTo = -1;
      }
    };

    /** Width changes: rebuild columns and canvases. The viewport height is read only here, so a phone's URL bar can't rescale the beach. */
    const reallocate = () => {
      w = el.clientWidth;
      vh = window.innerHeight;
      shore = clamp(vh * 0.17, 104, 168);
      swashMax = vh * 0.2;
      // Foam and lines stay crisp at 1× (1.25× on strong devices).
      dpr = Math.min(window.devicePixelRatio || 1, byTier(1.25, 1, 1));
      step = byTier(10, 12, 16);
      cols = Math.ceil(w / step) + 1;
      still = new Float32Array(cols);
      shoreline = new Float32Array(cols);
      wetTop = new Float32Array(cols);
      stillLobes = Float32Array.from({ length: Math.ceil(w / 120) + 3 }, () => rand() * 2 - 1);
      c.width = Math.round(w * dpr);
      lo.width = light.width = Math.round(w * loScale);
      H = 0;
      remeasure();
      sparkles = Array.from({ length: byTier(80, 56, 32) }, () => ({
        x: rand() * w,
        y: rand(),
        ph: rand() * Math.PI * 2,
        f: 0.9 + rand() * 1.6,
      }));
      for (const wv of waves) {
        wv.edge = new Float32Array(cols);
        if (wv.mark && wv.mark.length !== cols) wv.mark = null;
      }
      for (let k = wets.length - 1; k >= 0; k--) if (wets[k].line.length !== cols) wets.splice(k, 1);
    };

    /**
     * Where a wave is and how much of it is foam at time t.
     * mode 0: coming in (a swell, breaking as it shoals) · 1: running up · 2: hanging · 3: backwash.
     */
    const phase = (wv: Wave, t: number) => {
      let a = t - wv.born;
      if (a < wv.travel) {
        const u = a / wv.travel;
        const base = level - wv.dist * (1 - Math.pow(u, 1.15));
        const breakAt = Math.min(wv.dist * 0.62, 300);
        return { mode: 0, base, amp: 0.5 + 0.4 * u, foam: clamp((breakAt - (level - base)) / breakAt) };
      }
      a -= wv.travel;
      if (a < UP) {
        const u = a / UP;
        return { mode: 1, base: level + wv.reach * (1 - Math.pow(1 - u, 2.6)), amp: 0.55 + 0.45 * u, foam: 1 };
      }
      a -= UP;
      if (a < STAND) return { mode: 2, base: level + wv.reach, amp: 1, foam: 1 };
      const b = Math.min(1, (a - STAND) / BACK);
      return { mode: 3, base: level + wv.reach * (1 - smoothstep(0, 1, b)), amp: 1 - b * 0.5, foam: 1 - b };
    };
    const lifeOf = (wv: Wave) => wv.travel + UP + STAND + BACK;

    const fillEdge = (wv: Wave, base: number, amp: number, t: number) => {
      const lobeAmp = Math.min(26, w * 0.03) * amp;
      for (let i = 0; i < cols; i++) {
        const x = i * step;
        wv.edge[i] = base + lobeAmp * sample(wv.lobes, x / LOBE + wv.drift * t) + 4.5 * amp * sample(wv.ripple, x / RIP - t * 0.35);
      }
    };

    /** Points along a profile, lifted by `lift` px toward the sea. */
    const trace = (path: CanvasPath, line: Float32Array, lift = 0) => {
      path.moveTo(0, line[0] - lift);
      for (let i = 1; i < cols; i++) path.lineTo(i * step, line[i] - lift);
    };

    /** A band following a profile, between two (varying) lifts toward the sea. */
    const band = (line: Float32Array, near: (i: number) => number, far: (i: number) => number) => {
      const p = new Path2D();
      p.moveTo(0, line[0] - far(0));
      for (let i = 1; i < cols; i++) p.lineTo(i * step, line[i] - far(i));
      for (let i = cols - 1; i >= 0; i--) p.lineTo(i * step, line[i] - near(i));
      p.closePath();
      return p;
    };
    const ribbon = (line: Float32Array, thick: (i: number) => number) => band(line, () => 0, thick);

    /** The area between a fixed y and a profile. */
    const down = (top: number, line: Float32Array) => {
      const p = new Path2D();
      p.moveTo(0, top);
      for (let i = 0; i < cols; i++) p.lineTo(i * step, line[i]);
      p.lineTo(w, top);
      p.closePath();
      return p;
    };

    /** The area between two profiles (upper first). */
    const between = (upper: Float32Array, lower: Float32Array) => {
      const p = new Path2D();
      p.moveTo(0, upper[0]);
      for (let i = 1; i < cols; i++) p.lineTo(i * step, upper[i]);
      for (let i = cols - 1; i >= 0; i--) p.lineTo(i * step, lower[i]);
      p.closePath();
      return p;
    };

    const offset = new DOMMatrix();
    /**
     * Fill a path with a pattern moved by whole device pixels and never
     * resampled: `px` is the device-pixel size of a CSS pixel on that canvas.
     */
    const withPattern = (
      g: CanvasRenderingContext2D,
      pattern: CanvasPattern | null,
      path: Path2D,
      alpha: number,
      px: number,
      ox: number,
      oy = 0,
    ) => {
      if (!pattern || alpha <= 0.01) return;
      offset.a = offset.d = 1 / px;
      offset.e = Math.round(ox * px) / px;
      offset.f = Math.round(oy * px) / px;
      pattern.setTransform(offset);
      g.globalAlpha = alpha;
      g.fillStyle = pattern;
      g.fill(path);
      g.globalAlpha = 1;
    };

    /**
     * The water's colour by y: deep teal along the seam, easing to light
     * turquoise over the shelf (where the copy sits, ink stays ~6:1), then
     * clear and a touch warm at the waterline, fading out over the swash.
     * Sampled into many even stops so the gradient has no visible kinks.
     */
    const seaRgb = /^#[0-9a-f]{6}$/i.test(seaTop) ? hexToRgb(seaTop).map((v) => v * 255) : [44, 124, 130];
    const DEEP = [seaRgb[0], seaRgb[1], seaRgb[2], 1];
    const SHELF = [104, 180, 176, 0.82];
    const EDGE = [188, 216, 200, 0.24];
    const DRY_EDGE = [200, 222, 206, 0];
    const mix4 = (a: number[], b: number[], u: number) => {
      const s = u * u * (3 - 2 * u);
      return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, a[3] + (b[3] - a[3]) * s];
    };
    const tintAt = (y: number, shelfY: number) => {
      if (y <= shelfY) return mix4(DEEP, SHELF, clamp(y / Math.max(shelfY, 1)));
      if (y <= level) return mix4(SHELF, EDGE, Math.pow(clamp((y - shelfY) / Math.max(level - shelfY, 1)), 1.35));
      return mix4(EDGE, DRY_EDGE, clamp((y - level) / swashMax));
    };

    const edgeAt = (x: number) => {
      if (!cols || level < 0) return -1;
      return shoreline[clamp(Math.round(x / step), 0, cols - 1)];
    };
    surf.edgeAt = edgeAt;

    const advance = (t: number, dt: number) => {
      const target = levelFor(tideHeightNow());
      level = level < 0 ? target : level + (target - level) * Math.min(1, dt * 3);
      surf.seaBottom = Math.min(180, level * 0.4) + 20;
      if (t >= nextAt) {
        waves.push(makeWave(t));
        nextAt = t + 3.2 + rand() * 2;
      }
      for (let k = waves.length - 1; k >= 0; k--) {
        const wv = waves[k];
        const age = t - wv.born;
        if (!wv.mark && age >= wv.travel + UP) {
          // Freeze the high-water line from the current lobes.
          fillEdge(wv, level + wv.reach, 1, t);
          wv.mark = Float32Array.from(wv.edge);
          wets.push({ line: wv.mark, at: t + BACK * 0.5 });
        }
        if (age > lifeOf(wv)) waves.splice(k, 1);
      }
    };

    /** The band [from, to] last drawn (section px), and the extent last cleared. */
    let drawnFrom = 0;
    let drawnTo = -1;
    let blank = false;

    /** Run a masked layer: fill `body` on the offscreen canvas, keep it where `mask` says, lay it over the water. */
    const masked = (b0: number, b1: number, paint: () => void, stops: [number, number][], alpha: number) => {
      cctx.setTransform(1, 0, 0, 1, 0, 0);
      cctx.globalCompositeOperation = "source-over";
      cctx.clearRect(0, Math.floor(b0 * loScale), light.width, Math.ceil((b1 - b0) * loScale) + 2);
      cctx.save();
      cctx.setTransform(loScale, 0, 0, loScale, 0, 0);
      cctx.beginPath();
      cctx.rect(0, b0, w, b1 - b0);
      cctx.clip();
      paint();
      cctx.restore();
      cctx.setTransform(loScale, 0, 0, loScale, 0, 0);
      const top = stops[0][0];
      const bottom = stops[stops.length - 1][0];
      const mask = cctx.createLinearGradient(0, top, 0, bottom);
      for (const [y, a] of stops) mask.addColorStop(clamp((y - top) / Math.max(bottom - top, 1)), `rgba(0,0,0,${a})`);
      cctx.globalCompositeOperation = "destination-in";
      cctx.fillStyle = mask;
      cctx.fillRect(0, b0, w, b1 - b0);
      cctx.globalCompositeOperation = "source-over";
      lctx.save();
      lctx.setTransform(1, 0, 0, 1, 0, 0);
      lctx.globalAlpha = alpha;
      lctx.drawImage(light, 0, 0);
      lctx.restore();
    };

    const draw = (t: number, b0: number, b1: number) => {
      // The still water laps gently; running-up sheets push the shoreline further.
      for (let i = 0; i < cols; i++) {
        const x = i * step;
        // Broad cusps that slowly reshape, small lapping on top.
        still[i] =
          level +
          16 * sample(stillLobes, x / 280 + t * 0.015 + 3) +
          5 * Math.sin(x * 0.01 + t * 0.8) +
          4 * sample(stillLobes, x / 120 + t * 0.05);
        shoreline[i] = still[i];
      }
      const phases = waves.map((wv) => {
        const p = phase(wv, t);
        fillEdge(wv, p.base, p.amp, t);
        if (p.mode > 0) for (let i = 0; i < cols; i++) if (wv.edge[i] > shoreline[i]) shoreline[i] = wv.edge[i];
        return p;
      });
      let lowest = 0;
      for (let i = 0; i < cols; i++) if (shoreline[i] > lowest) lowest = shoreline[i];
      if (wets.length) lowest = Math.max(lowest, level + swashMax * 1.4);

      // Clear what was drawn before and what is drawn now (nothing stale is ever left behind).
      const c0 = Math.max(0, Math.min(drawnFrom, b0));
      const c1 = Math.min(H, Math.max(drawnTo, b1));
      const clearBoth = () => {
        lctx.setTransform(loScale, 0, 0, loScale, 0, 0);
        lctx.clearRect(0, c0, w, c1 - c0 + 2);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, c0, w, c1 - c0 + 2);
      };

      // Nothing wet in this band of the beach: clear once, then rest.
      if (b0 > lowest + 40) {
        if (!blank) {
          clearBoth();
          blank = true;
        }
        return;
      }
      blank = false;
      clearBoth();

      lctx.save();
      lctx.beginPath();
      lctx.rect(0, b0, w, b1 - b0);
      lctx.clip();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, b0, w, b1 - b0);
      ctx.clip();
      ctx.setLineDash([]);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Wet sand left behind: from the water's edge to where the wave stopped,
      // fading in just past the waterline, drying away over a few seconds.
      for (let k = wets.length - 1; k >= 0; k--) {
        const wet = wets[k];
        const life = Math.min(1, 1 - (t - wet.at) / DRY);
        if (life <= 0) {
          wets.splice(k, 1);
          continue;
        }
        for (let i = 0; i < cols; i++) wetTop[i] = Math.min(shoreline[i], wet.line[i]);
        const a = 0.2 * Math.pow(life, 1.4);
        const damp = lctx.createLinearGradient(0, level - 20, 0, level + 40);
        damp.addColorStop(0, "rgba(150,118,80,0)");
        damp.addColorStop(1, `rgba(150,118,80,${a.toFixed(3)})`);
        lctx.fillStyle = damp;
        lctx.fill(between(wetTop, wet.line));
        ctx.strokeStyle = `rgba(126,96,60,${(a * 1.1).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        trace(ctx, wet.line, -1.5);
        ctx.stroke();
      }

      // One body of water, coloured by a smooth depth curve.
      const body = down(0, shoreline);
      const end = level + swashMax;
      const shelfY = Math.min(180, level * 0.4);
      const tint = lctx.createLinearGradient(0, 0, 0, end);
      const N = 16;
      for (let k = 0; k <= N; k++) {
        const y = (k / N) * end;
        const [r, g, bl, al] = tintAt(y, shelfY);
        tint.addColorStop(k / N, `rgba(${r.toFixed(0)},${g.toFixed(0)},${bl.toFixed(0)},${al.toFixed(3)})`);
      }
      lctx.setTransform(loScale, 0, 0, loScale, 0, 0);
      lctx.fillStyle = tint;
      lctx.fill(body);

      // The seabed showing through, strongest at middling depths.
      if (bed) {
        const seabed = bed;
        masked(
          b0,
          b1,
          () => {
            cctx.setTransform(loScale, 0, 0, loScale, 0, 0);
            cctx.clip(body);
            cctx.setTransform(1, 0, 0, 1, 0, 0);
            cctx.drawImage(seabed, 0, 0);
          },
          [
            [0, 0],
            [shelfY, 0.35],
            [shelfY + (level - shelfY) * 0.35, 1],
            [level, 0.45],
            [end, 0],
          ],
          0.4,
        );
      }

      // Caustics, only where the water is shallow.
      if (caustic) {
        masked(
          b0,
          b1,
          () => {
            cctx.setTransform(loScale, 0, 0, loScale, 0, 0);
            withPattern(cctx, caustic, body, 1, loScale, t * 9, t * 5);
            withPattern(cctx, caustic2, body, 0.7, loScale, -t * 7, t * 3);
          },
          [
            [level - 260, 0],
            [level - 120, 0.5],
            [level, 1],
            [end, 0.75],
          ],
          0.18,
        );
      }

      // Where the page above gives way to the sea: a slow, drifting swell line.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const crestH = clamp(w * 0.06, 36, 80) * 0.55;
      if (b0 < crestH + 6) {
        const crest = new Path2D();
        crest.moveTo(0, 0);
        for (let i = 0; i < cols; i++) {
          const x = i * step;
          crest.lineTo(x, crestH * (0.5 + 0.32 * Math.sin(x * 0.0042 - t * 0.22) + 0.18 * Math.sin(x * 0.011 + t * 0.35)));
        }
        crest.lineTo(w, 0);
        crest.closePath();
        ctx.fillStyle = paper;
        ctx.fill(crest);
      }

      // Where water meets sand: a thin damp rim just beyond, a faint meniscus.
      ctx.strokeStyle = "rgba(140,108,70,0.14)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      trace(ctx, shoreline, -1.5);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      trace(ctx, shoreline, 1);
      ctx.stroke();

      // Foam stranded at the high-water line while the backwash runs.
      waves.forEach((wv, k) => {
        const p = phases[k];
        if (!wv.mark || p.mode !== 3) return;
        const a = Math.pow(p.foam, 1.5);
        if (a < 0.02) return;
        const mark = wv.mark;
        withPattern(ctx, foam, ribbon(mark, (i) => 3 + 7 * (0.5 + 0.5 * sample(wv.ripple, (i * step) / 27 + 3))), 0.9 * a, dpr, wv.dash[2] * 9);
        ctx.strokeStyle = `rgba(255,253,248,${(0.7 * a).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.setLineDash(wv.bubbles);
        ctx.lineDashOffset = (1 - p.foam) * 20;
        ctx.beginPath();
        trace(ctx, mark, 12);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // The waves, oldest first.
      waves.forEach((wv, k) => {
        const p = phases[k];
        const slide = wv.dash[2] * 9 + t * 14 * (wv.drift > 0 ? 1 : -1);

        if (p.mode === 0) {
          const f = p.foam;
          // The swell: a faint lit face and a darker back, fading as it starts to break.
          const swell = 1 - Math.min(1, f * 2.5);
          if (swell > 0.02) {
            // Thin where the swell is low, fuller where its lobes stand up.
            const face = (i: number) => 4 + 8 * (0.5 + 0.5 * sample(wv.lobes, (i * step) / 70 + 4));
            ctx.fillStyle = `rgba(255,255,255,${(0.05 * swell).toFixed(3)})`;
            ctx.fill(ribbon(wv.edge, face));
            ctx.fillStyle = `rgba(14,58,64,${(0.04 * swell).toFixed(3)})`;
            ctx.fill(band(wv.edge, face, (i) => face(i) + 16 + 14 * sample(wv.ripple, (i * step) / 50)));
          }
          if (f > 0.01) {
            // Breaking: foam piles up on the crest and spills a lacy trail behind it.
            const th = (i: number) => (4 + 26 * f) * (0.55 + 0.45 * sample(wv.lobes, (i * step) / 60 + 2));
            const trail = (i: number) => th(i) + 18 + 70 * f + 14 * sample(wv.ripple, (i * step) / 44 + 5);
            ctx.fillStyle = `rgba(255,255,255,${(0.05 * f).toFixed(3)})`;
            ctx.fill(band(wv.edge, th, trail));
            withPattern(ctx, foam, band(wv.edge, th, trail), 0.28 * f, dpr, slide * 0.6);
            withPattern(ctx, foam, ribbon(wv.edge, th), 0.4 + 0.55 * f, dpr, slide);
            ctx.strokeStyle = `rgba(255,255,255,${(0.2 * f).toFixed(3)})`;
            ctx.lineWidth = 1.2;
            ctx.setLineDash(wv.dash);
            ctx.beginPath();
            trace(ctx, wv.edge, 26 + 40 * f);
            ctx.stroke();
            ctx.strokeStyle = `rgba(255,253,248,${(0.3 + 0.5 * f).toFixed(3)})`;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            trace(ctx, wv.edge);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          return;
        }

        if (p.mode <= 2) {
          // Running up: a lacy, uneven band of foam with a bright rim…
          const front = ribbon(wv.edge, (i) => 5 + 10 * (0.5 + 0.5 * sample(wv.ripple, (i * step) / 31 + 7)) * (0.6 + 0.4 * p.amp));
          withPattern(ctx, foam, front, 0.95, dpr, slide);
          ctx.strokeStyle = "rgba(255,255,255,0.9)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          trace(ctx, wv.edge, 0.5);
          ctx.stroke();
          // …bubbles just behind it, and lace trailing further back.
          ctx.strokeStyle = "rgba(255,255,255,0.62)";
          ctx.lineWidth = 2.2;
          ctx.setLineDash(wv.bubbles);
          ctx.lineDashOffset = -t * 6;
          ctx.beginPath();
          trace(ctx, wv.edge, 18);
          ctx.stroke();
          ctx.lineWidth = 1.4;
          ctx.lineDashOffset = 9 - t * 4;
          ctx.beginPath();
          trace(ctx, wv.edge, 23);
          ctx.stroke();
          ctx.lineDashOffset = 0;
          ctx.lineWidth = 1.2;
          ctx.setLineDash(wv.dash);
          ctx.strokeStyle = "rgba(255,255,255,0.35)";
          ctx.beginPath();
          trace(ctx, wv.edge, 26 + 8 * p.amp);
          ctx.stroke();
          ctx.setLineDash([]);
          return;
        }

        // Backwash: a thin glassy rim, a little foam still clinging to it.
        withPattern(ctx, foam, ribbon(wv.edge, () => 3), 0.4 * p.foam, dpr, slide);
        ctx.strokeStyle = `rgba(255,255,255,${(0.22 + 0.3 * p.foam).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        trace(ctx, wv.edge, 1);
        ctx.stroke();
      });

      // Glints of sun on the water, spread over whatever is wet.
      ctx.fillStyle = "#fff";
      const span = level + swashMax * 0.4;
      for (const s of sparkles) {
        const y = s.y * span;
        if (y < b0 || y > b1 || y > edgeAt(s.x) - 6) continue;
        const a = Math.pow(Math.max(0, Math.sin(t * s.f + s.ph)), 16);
        if (a < 0.05) continue;
        ctx.globalAlpha = a * 0.9;
        ctx.fillRect(s.x - 1, y - 1, 2, 2);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      lctx.restore();
      drawnFrom = b0;
      drawnTo = b1;
    };

    reallocate();
    let lastWidth = w;
    const ro = new ResizeObserver(() => {
      if (Math.abs(section.clientWidth - lastWidth) > 1) {
        lastWidth = section.clientWidth;
        reallocate();
      } else remeasure();
    });
    ro.observe(section);
    ScrollTrigger.addEventListener("refresh", remeasure);

    /** The band to draw: what is on screen, plus half a screen either side. */
    const bandNow = () => {
      const top = -box.top();
      const screen = window.innerHeight;
      return [clamp(top - screen * 0.5, 0, H), clamp(top + screen * 1.5, 0, H), top, screen] as const;
    };

    // Reduced motion: no time passes; draw the whole beach once and let the page scroll it.
    const T0 = 40;
    let started = false;
    let drawn = -1;
    // Only while the shore is on screen: this is the heaviest canvas on the page.
    const stop = tickWhileVisible(
      el,
      (time) => {
        if (env.reduced) {
          if (!started) {
            started = true;
            level = levelFor(tideHeightNow());
            surf.seaBottom = Math.min(180, level * 0.4) + 20;
            const wv = makeWave(0);
            wv.born = T0 - wv.travel - UP - 0.1;
            waves.push(wv);
          }
          if (drawnTo < 0) draw(T0, 0, H);
          return;
        }
        if (!started) {
          started = true;
          level = levelFor(tideHeightNow());
          // Open with one wave running up and another on its way, so the beach is never empty.
          const a = makeWave(0);
          a.born = time - a.travel - UP * 0.6;
          const b = makeWave(0);
          b.born = time - b.travel * 0.55;
          waves.push(a, b);
          nextAt = time + 1.6;
        }
        const [b0, b1, top, screen] = bandNow();
        // Scrolled past what was drawn: draw now, whatever the frame budget says.
        const uncovered = top < drawnFrom || top + screen > drawnTo;
        if (!uncovered && time - drawn < FRAME - 0.002) return;
        const since = drawn < 0 ? FRAME : time - drawn;
        drawn = time;
        advance(time, since);
        draw(time, b0, b1);
      },
      "0px",
    );

    return () => {
      stop();
      ro.disconnect();
      box.dispose();
      stopCaustic();
      ScrollTrigger.removeEventListener("refresh", remeasure);
      surf.edgeAt = () => -1;
    };
  }, []);

  return (
    <div ref={host} className="pointer-events-none absolute inset-x-0 top-0" aria-hidden="true">
      <canvas ref={water} className="absolute inset-0 block h-full w-full" />
      <canvas ref={detail} className="absolute inset-0 block h-full w-full" />
    </div>
  );
}
