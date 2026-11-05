"use client";

import { useEffect, useRef } from "react";
import { byTier, env, initEnv } from "@/lib/env";
import { seeded } from "@/lib/math";
import { pointer } from "@/lib/pointer";
import { stickyFrame } from "@/lib/rect";
import { scroll } from "@/lib/scroll";
import { tickWhileVisible } from "@/lib/ticker";

const wrap = (v: number, size: number) => {
  const span = size + 8;
  return ((((v + 4) % span) + span) % span) - 4;
};

type Flake = { x: number; y: number; vx: number; vy: number; r: number; style: string; drift: number };

/**
 * Marine snow: organic flakes falling through the dark. Moving the cursor
 * through them stirs eddies. The canvas is one screen tall and sticky; the
 * flakes are shifted by the scroll so they stay put in the water.
 */
export function MarineSnow({ density = 1, color = "232, 238, 232" }: { density?: number; color?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    initEnv();
    const c = canvas.current;
    const el = host.current;
    const ctx = c?.getContext("2d");
    if (!c || !el || !ctx) return;
    const rand = seeded(42);

    let w = 0;
    let h = 0;
    let dpr = 1;
    const flakes: Flake[] = [];
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        ctx.fillStyle = f.style;
        ctx.fillRect(f.x, f.y, f.r, f.r);
      }
    };
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      w = el.clientWidth;
      h = el.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      if (env.reduced) draw();
    };
    resize();
    const n = Math.round(byTier(110, 70, 40) * density);
    for (let i = 0; i < n; i++) {
      flakes.push({
        x: rand() * w,
        y: rand() * h,
        vx: 0,
        vy: 0,
        r: 0.6 + rand() * 1.8,
        style: `rgba(${color}, ${(0.15 + rand() * 0.45).toFixed(2)})`,
        drift: rand() * 10,
      });
    }
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    if (env.reduced) {
      draw();
      return () => ro.disconnect();
    }

    let lastPX = NaN;
    let lastPY = NaN;
    const frame = stickyFrame(el.parentElement ?? el);
    let lastScroll = scroll.y;
    const stop = tickWhileVisible(el, (time, dt) => {
      const px = pointer.x - frame.box.left;
      const py = pointer.y - frame.top(h);
      const pvx = Number.isNaN(lastPX) ? 0 : (px - lastPX) / Math.max(dt, 0.001);
      const pvy = Number.isNaN(lastPY) ? 0 : (py - lastPY) / Math.max(dt, 0.001);
      lastPX = px;
      lastPY = py;
      const ds = scroll.y - lastScroll;
      lastScroll = scroll.y;
      for (const f of flakes) {
        const dx = f.x - px;
        const dy = f.y - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < 120 * 120) {
          const k = 1 - Math.sqrt(d2) / 120;
          f.vx += (pvx * 0.03 - dy * 0.6) * k * dt * 10;
          f.vy += (pvy * 0.03 + dx * 0.6) * k * dt * 10;
        }
        f.vx *= Math.pow(0.25, dt);
        f.vy *= Math.pow(0.25, dt);
        f.x += (f.vx + Math.sin(time * 0.4 + f.drift) * 6) * dt;
        f.y += (f.vy + 9 * f.r) * dt - ds;
        // Wrap by modulo: a long scroll jump keeps the flakes spread instead of piling them on one edge.
        f.y = wrap(f.y, h);
        f.x = wrap(f.x, w);
      }
      draw();
    });

    return () => {
      stop();
      frame.dispose();
      ro.disconnect();
    };
  }, [density, color]);

  return (
    <div ref={host} className="pointer-events-none sticky top-0 -mb-[100svh] h-[100svh]" aria-hidden="true">
      <canvas ref={canvas} className="h-full w-full" />
    </div>
  );
}
