"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import { ALARM_SECONDS, LANTERN_DARK, LANTERN_RADIUS_VMAX, deepState, lanternState, markFound } from "@/lib/deep";
import { byTier, env, initEnv } from "@/lib/env";
import { smoothstep } from "@/lib/math";
import { trackRect } from "@/lib/rect";
import { tickWhileVisible } from "@/lib/ticker";
import { createAngler } from "./creatures/angler";
import { createAtolla } from "./creatures/atolla";
import { createGulper } from "./creatures/gulper";
import { type Creature, type Lamp, getSpriteVersion, makeGlow } from "./creatures/kit";
import { createLoosejaw } from "./creatures/loosejaw";
import { createSiphonophore } from "./creatures/siphonophore";

const MAKERS: Record<string, (seed: number, lite: boolean) => Creature> = {
  angler: createAngler,
  atolla: createAtolla,
  gulper: createGulper,
  loosejaw: createLoosejaw,
  siphonophore: createSiphonophore,
};

type Placed = {
  id: string;
  el: HTMLElement;
  c: Creature;
  box: { x: number; y: number; w: number; h: number };
  /** Caption anchor for the leader line, section coordinates. */
  cap: { x: number; y: number } | null;
  lamp: Lamp;
  /** Accumulated dwell time (s) with the lantern held over this specimen. */
  dwell: number;
};

/** Animals this far outside the screen still move, so they never pop in mid-pose. */
const MARGIN = 220;

/**
 * The animals of Fig. 3, alive. One screen-sized canvas over the lantern's
 * darkness draws, per frame: each nearby animal's body (lit from the side the
 * lantern is on), a caption leader line, then a mask with exactly the lantern
 * hole's falloff (so bodies show only where the lamp reaches, like the DOM
 * captions under the darkness), then the animals' own lights on top. Animals
 * live in DOM placeholder boxes and never leave them.
 */
export function Deep() {
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    initEnv();
    const el = host.current;
    const fr = frame.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    const section = el?.parentElement;
    if (!el || !fr || !cv || !ctx || !section) return;
    const sec = trackRect(section);
    const lite = env.tier === "low";

    let dpr = 1;
    let w = 0;
    let h = 0;
    let radius = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, byTier(1.5, 1.25, 1));
      w = fr.clientWidth;
      h = fr.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      radius = (LANTERN_RADIUS_VMAX * Math.max(window.innerWidth, window.innerHeight)) / 100;
      drawn = true; // force a clear on the next frame
    };

    const placed: Placed[] = [];
    section.querySelectorAll<HTMLElement>("[data-creature]").forEach((node, i) => {
      const make = MAKERS[node.dataset.creature ?? ""];
      if (!make) return;
      placed.push({
        id: node.dataset.creature!,
        el: node,
        c: make(101 + i * 37, lite),
        box: { x: 0, y: 0, w: 1, h: 1 },
        cap: null,
        lamp: { x: -9999, y: -9999, k: 0 },
        dwell: 0,
      });
    });

    const measure = () => {
      const s = section.getBoundingClientRect();
      for (const p of placed) {
        const r = p.el.getBoundingClientRect();
        p.box = { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
        const cap = section.querySelector<HTMLElement>(`[data-caption-for="${p.id}"] .plate-fig`);
        if (cap) {
          const c = cap.getBoundingClientRect();
          p.cap = { x: c.left + c.width / 2 - s.left, y: c.top - s.top - 3 };
        }
      }
    };

    // Settle springs and chains before the first frame, so nothing starts mid-fall.
    const settle = () => {
      for (const p of placed) for (let i = 0; i < 45; i++) p.c.step(1 / 30, 2 + i / 30, p.lamp);
    };

    let drawn = false;
    resize();
    measure();
    settle();
    const ro = new ResizeObserver(resize);
    ro.observe(fr);
    const ro2 = new ResizeObserver(measure);
    ro2.observe(section);
    ScrollTrigger.addEventListener("refresh", measure);

    const glows = new Map<string, HTMLCanvasElement>();
    const glow = (rgb: string) => {
      let g = glows.get(rgb);
      if (!g) {
        g = makeGlow(rgb);
        glows.set(rgb, g);
      }
      return g;
    };

    const interval = byTier(1 / 60, 1 / 30, 1 / 30);
    let acc = 0;
    let lastLX = NaN;
    let lastLY = NaN;
    let lastScale = NaN;
    let lastOff = NaN;
    let lastAlarm = false;
    let lastSpriteVersion = -1;
    /** Reduced motion draws one composed moment instead of the clock. */
    const STILL_T = 2;

    const stop = tickWhileVisible(section, (time, dt) => {
      acc += dt;
      const lx = lanternState.x;
      const ly = lanternState.y;
      const ls = lanternState.scale;
      const secTop = sec.top();
      const top = Math.min(Math.max(secTop, 0), secTop + sec.box.height - h);
      const off = secTop - top;
      const now = performance.now() / 1000;
      const alarm = now - deepState.alarmAt < ALARM_SECONDS;
      const sv = getSpriteVersion();
      const moved = lx !== lastLX || ly !== lastLY || ls !== lastScale || off !== lastOff || alarm !== lastAlarm || sv !== lastSpriteVersion;
      // Reduced motion: a still pose, redrawn only when the lamp, the view or the alarm changes.
      if (env.reduced ? !moved && drawn : acc < interval) return;
      lastAlarm = alarm;
      lastSpriteVersion = sv;
      const tt = env.reduced ? STILL_T : time;
      const step = Math.min(acc, 1 / 20);
      acc = 0;
      lastLX = lx;
      lastLY = ly;
      lastScale = ls;
      lastOff = off;

      const y0 = -off - MARGIN;
      const y1 = -off + h + MARGIN;
      const active = placed.filter((p) => p.box.y + p.box.h > y0 && p.box.y < y1);
      if (!active.length) {
        if (drawn) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, cv.width, cv.height);
          drawn = false;
        }
        return;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, off * dpr);
      ctx.clearRect(0, -off, w, h);
      const scaledR = radius * ls;
      const dark = scaledR * LANTERN_DARK[LANTERN_DARK.length - 1][0];

      for (const p of active) {
        const { x: bx, y: by, w: bw, h: bh } = p.box;
        const k = bw / p.c.w;
        p.lamp.x = (lx - bx) / k;
        p.lamp.y = (ly - by) / k;
        p.lamp.k = smoothstep(dark, scaledR * 0.05, Math.hypot(lx - (bx + bw / 2), ly - (by + bh / 2)));
        if (p.lamp.k > 0.32 && !deepState.found.has(p.id)) {
          p.dwell += env.reduced ? 1 : step;
          if (p.dwell >= 0.32) markFound(p.id);
        }
        if (!env.reduced) p.c.step(step, time, p.lamp);
        ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * bx, dpr * (by + off));
        p.c.body(ctx, p.lamp, tt);
        if (p.cap) {
          const [ax, ay] = p.c.anchor();
          ctx.setTransform(dpr, 0, 0, dpr, 0, off * dpr);
          const tx = bx + ax * k;
          const ty = by + ay * k;
          ctx.strokeStyle = "rgba(207, 230, 223, 0.34)";
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(p.cap.x, p.cap.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.fillStyle = "rgba(207, 230, 223, 0.58)";
          ctx.beginPath();
          ctx.arc(tx, ty, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Bodies only where the lantern reaches: the exact inverse of the CSS darkness.
      ctx.setTransform(dpr, 0, 0, dpr, 0, off * dpr);
      ctx.globalCompositeOperation = "destination-in";
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, dark);
      g.addColorStop(0, "rgba(0,0,0,1)");
      for (const [at, a] of LANTERN_DARK) g.addColorStop(Math.min(1, (scaledR * at) / dark), `rgba(0,0,0,${1 - a})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, -off, w, h);

      // Their own light, seen in the dark.
      ctx.globalCompositeOperation = "lighter";
      for (const p of active) {
        const k = p.box.w / p.c.w;
        ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * p.box.x, dpr * (p.box.y + off));
        p.c.lights(ctx, glow, tt, p.lamp, now, env.reduced);
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      drawn = true;
    });

    return () => {
      stop();
      sec.dispose();
      ro.disconnect();
      ro2.disconnect();
      ScrollTrigger.removeEventListener("refresh", measure);
    };
  }, []);

  return (
    <div ref={host} className="pointer-events-none absolute inset-0 z-[15]" aria-hidden="true">
      <div ref={frame} className="sticky top-0 h-[100svh] w-full">
        <canvas ref={canvas} className="block h-full w-full" />
      </div>
    </div>
  );
}
