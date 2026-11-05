"use client";

import { useEffect, useRef } from "react";
import { twilight } from "@/content/copy";
import { initEnv } from "@/lib/env";
import { clamp, lerp, smoothstep } from "@/lib/math";
import { daylightAt } from "@/lib/sky";
import { useSky } from "@/lib/sky-store";

const copy = twilight.sonar;
const SPAN = 24 * 3600_000;
const MAX_M = 800;
/** NOAA: the layer usually sits 300–500 m down by day; part of it rises at night. */
const DAY_M = 430;
const NIGHT_M = 95;
const RESIDENT_M = 465;
const DEPTH_TICKS = [0, 200, 400, 600, 800];

const localHour = (ms: number) => {
  const d = new Date(ms);
  return d.getHours() + d.getMinutes() / 60;
};

/** Integer hash → 0…1, stable for a given (column-time, row). */
const hash = (a: number, b: number) => {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Smooth 1-D value noise over absolute time, so features scroll with the trace. */
const wobble = (ms: number, period: number, seed: number) => {
  const u = ms / period;
  const i = Math.floor(u);
  const f = u - i;
  const s = f * f * (3 - 2 * f);
  return lerp(hash(i, seed), hash(i + 1, seed), s) * 2 - 1;
};

/** Depth of the migrating part of the layer at a moment. The climb and the sinking take a couple of hours. */
export function layerDepth(ms: number) {
  const h = localHour(ms);
  const light = (daylightAt(h - 0.9) + daylightAt(h - 0.3) + daylightAt(h + 0.3) + daylightAt(h + 0.9)) / 4;
  const base = lerp(NIGHT_M, DAY_M, smoothstep(0, 1, light));
  return base + wobble(ms, 50 * 60_000, 7) * 22 + wobble(ms, 13 * 60_000, 9) * 8;
}

function trend(ms: number) {
  const d = layerDepth(ms + 15 * 60_000) - layerDepth(ms - 15 * 60_000);
  if (d > 6) return copy.sinking;
  if (d < -6) return copy.rising;
  return layerDepth(ms) < 250 ? copy.holdingHigh : copy.holdingDeep;
}

/** exp(-z²) for z in 0…4, so the painter does table lookups instead of exp() per pixel. */
const GAUSS = Float32Array.from({ length: 512 }, (_, i) => Math.exp(-((i / 128) ** 2)));
const gauss = (z: number) => {
  const i = Math.abs(z) * 128;
  return i >= 511 ? 0 : GAUSS[i | 0];
};

const clock = (ms: number) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/**
 * Fig. 2 — an echogram of the deep scattering layer for the visitor's last
 * 24 hours: a speckled sonar trace that rises at their dusk and sinks at
 * their dawn. Painted once into ImageData in idle slices (no per-frame cost),
 * repainted only when the clock moves ten minutes or the time dial scrubs.
 */
export function Echogram() {
  const sky = useSky();
  const chart = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cross = useRef<HTMLDivElement>(null);
  const hover = useRef<HTMLParagraphElement>(null);
  const nowMs = sky ? Math.floor(sky.ms / 600_000) * 600_000 : 0;

  // Paint when near the viewport, again when the (ten-minute) clock or dial changes.
  useEffect(() => {
    initEnv();
    const c = canvas.current;
    const box = chart.current;
    const ctx = c?.getContext("2d");
    if (!c || !box || !ctx || !nowMs) return;

    let job = 0;
    let started = false;
    const idle = (fn: (d?: IdleDeadline) => void) =>
      window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 120 }) : window.setTimeout(fn, 16);
    const cancel = (id: number) => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : window.clearTimeout(id));

    const paint = () => {
      started = true;
      const W = Math.max(1, Math.round(box.clientWidth));
      const H = Math.max(1, Math.round(box.clientHeight));
      const img = ctx.createImageData(W, H);
      const px = img.data;
      const msPerCol = SPAN / W;
      const surface = Float32Array.from({ length: H }, (_, y) => 0.7 * Math.exp(-((y / (H - 1)) * MAX_M) / 9) + 0.014);
      let x = 0;
      const step = (deadline?: IdleDeadline) => {
        // A callback fired by its timeout reports no idle time left; take a small slice anyway.
        const budget = deadline && !deadline.didTimeout ? Math.max(deadline.timeRemaining() - 1, 3) : 6;
        const until = performance.now() + budget;
        while (x < W && performance.now() < until) {
          const t = nowMs - SPAN + x * msPerCol;
          const col = Math.floor(t / msPerCol);
          const mig = layerDepth(t);
          const clump = 0.55 + 0.45 * (0.5 + 0.5 * wobble(t, 25 * 60_000, 3));
          const spread = 34 + 16 * (0.5 + 0.5 * wobble(t, 40 * 60_000, 5));
          const res = RESIDENT_M + wobble(t, 90 * 60_000, 11) * 18;
          const sun = daylightAt(localHour(t));
          for (let y = 0; y < H; y++) {
            const m = (y / (H - 1)) * MAX_M;
            let i = clump * gauss((m - mig) / spread) + 0.38 * gauss((m - res) / 62) + surface[y];
            if (y < 4) i = 0.08 + 0.32 * sun;
            const r = hash(col, y);
            const o = (y * W + x) * 4;
            const alpha = r < i * 0.55 ? 120 + 135 * hash(col + 17, y) : i * 46;
            px[o] = 228;
            px[o + 1] = 236;
            px[o + 2] = 230;
            px[o + 3] = alpha;
          }
          x++;
        }
        if (x < W) job = idle(step);
        else {
          c.width = W;
          c.height = H;
          ctx.putImageData(img, 0, 0);
          c.dataset.painted = "";
        }
      };
      job = idle(step);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started) paint();
      },
      { rootMargin: "60% 0px" },
    );
    io.observe(box);
    let ro: ResizeObserver | null = null;
    let lastW = box.clientWidth;
    const debounce = { id: 0 };
    ro = new ResizeObserver(() => {
      if (Math.abs(box.clientWidth - lastW) < 2 || !started) return;
      lastW = box.clientWidth;
      window.clearTimeout(debounce.id);
      debounce.id = window.setTimeout(() => {
        cancel(job);
        paint();
      }, 200);
    });
    ro.observe(box);

    return () => {
      io.disconnect();
      ro?.disconnect();
      cancel(job);
      window.clearTimeout(debounce.id);
    };
  }, [nowMs]);

  // Hover / drag along the trace to read it.
  useEffect(() => {
    const box = chart.current;
    const line = cross.current;
    const read = hover.current;
    if (!box || !line || !read || !nowMs) return;
    let rect = box.getBoundingClientRect();
    const measure = () => (rect = box.getBoundingClientRect());
    const move = (e: PointerEvent) => {
      const f = clamp((e.clientX - rect.left) / rect.width);
      const t = nowMs - SPAN + f * SPAN;
      const m = layerDepth(t);
      line.style.transform = `translate3d(${(f * rect.width).toFixed(1)}px, 0, 0)`;
      line.style.setProperty("--y", `${((m / MAX_M) * rect.height).toFixed(1)}px`);
      read.textContent = `${clock(t)} · ${copy.layer} ≈ ${Math.round(m / 10) * 10} m · ${trend(t)}`;
      box.dataset.reading = "";
    };
    const enter = () => measure();
    const leave = () => delete box.dataset.reading;
    box.addEventListener("pointerenter", enter);
    box.addEventListener("pointerdown", enter);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    box.addEventListener("pointercancel", leave);
    window.addEventListener("resize", measure);
    return () => {
      box.removeEventListener("pointerenter", enter);
      box.removeEventListener("pointerdown", enter);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
      box.removeEventListener("pointercancel", leave);
      window.removeEventListener("resize", measure);
    };
  }, [nowMs]);

  const now = sky ? sky.ms : 0;
  const nowDepth = now ? layerDepth(now) : DAY_M;
  // Six-hourly clock marks inside the window.
  const marks: { label: string; left: number }[] = [];
  if (now) {
    const d = new Date(now - SPAN);
    d.setMinutes(0, 0, 0);
    for (let t = d.getTime(); t <= now; t += 3600_000) {
      const h = new Date(t).getHours();
      const left = (t - (now - SPAN)) / SPAN;
      if (h % 6 === 0 && left > 0.04 && left < 0.92) marks.push({ label: `${String(h).padStart(2, "0")}:00`, left });
    }
  }
  const summary = now ? `${copy.now} ${clock(now)} · ${copy.layer} ≈ ${Math.round(nowDepth / 10) * 10} m · ${trend(now)}` : " ";

  return (
    <figure className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <p className="mono opacity-70">{copy.kicker}</p>
        <p className="mono opacity-60">{copy.trace}</p>
      </div>

      <div className="relative pb-7">
        <div ref={chart} className="echo relative h-[clamp(15rem,32vw,25rem)] touch-pan-y select-none" data-cursor-mode="bare" data-cursor-hint="Read" aria-hidden="true">
          <canvas ref={canvas} className="echo-canvas absolute inset-0 h-full w-full" />
          {DEPTH_TICKS.map((m) => (
            <div key={m} className="absolute inset-x-0 flex items-center gap-3" style={{ top: `${(m / MAX_M) * 100}%` }}>
              <span className="h-px flex-1 bg-[var(--color-shell)] opacity-[0.07]" />
              <span className="echo-tick mono mr-3 -translate-y-1/2 rounded px-1.5 text-[0.6rem]">{m} m</span>
            </div>
          ))}
          {/* now: the ping at the right edge */}
          <div className="absolute right-0 top-0 h-full w-px bg-[var(--color-coral)] opacity-60" />
          <span className="echo-ping-host absolute right-0" style={{ top: `${((nowDepth / MAX_M) * 100).toFixed(2)}%` }}>
            <span className="echo-ping" />
            <span className="echo-dot" />
          </span>
          {/* hover reading */}
          <div ref={cross} className="echo-cross pointer-events-none absolute left-0 top-0 h-full w-px">
            <span className="echo-cross-dot" />
          </div>
          <p ref={hover} className="echo-hover mono pointer-events-none absolute left-3 top-3 rounded-full px-3 py-1" />
          <p className="echo-now mono pointer-events-none absolute left-3 top-3 rounded-full px-3 py-1">{summary}</p>
        </div>
        <div className="mono pointer-events-none absolute inset-x-0 bottom-0 h-4 text-[0.6rem] opacity-60" aria-hidden="true">
          {marks.map((m) => (
            <span key={m.label} className="absolute -translate-x-1/2" style={{ left: `${(m.left * 100).toFixed(2)}%` }}>
              {m.label}
            </span>
          ))}
          <span className="absolute right-0 text-[var(--color-coral)] opacity-100">{copy.now}</span>
        </div>
      </div>
      <p className="sr-only">{summary}</p>

      <figcaption className="grid gap-5 md:grid-cols-[1.15fr_1fr] md:gap-12">
        <p className="display text-[clamp(1.7rem,1.1rem+2vw,2.9rem)] leading-[1.02]">{copy.title}</p>
        <div className="flex flex-col gap-3">
          <p className="leading-relaxed opacity-80">{copy.body}</p>
          <p className="mono opacity-60">{copy.note}</p>
          <p className="mono hidden opacity-50 md:block">{copy.hint}</p>
        </div>
      </figcaption>
    </figure>
  );
}
