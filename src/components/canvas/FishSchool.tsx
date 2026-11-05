"use client";

import { useEffect, useRef } from "react";
import { byTier, env, initEnv } from "@/lib/env";
import { seeded } from "@/lib/math";
import { pointer } from "@/lib/pointer";
import { stickyFrame } from "@/lib/rect";
import { tickWhileVisible } from "@/lib/ticker";

type Fish = { x: number; y: number; vx: number; vy: number; s: number; phase: number };
type Shoal = { fish: Fish[]; band: number; dir: 1 | -1; cruise: number; phase: number };

/** Silver catches the light in three steps; one path per step keeps fills cheap. */
const SHADES = ["rgba(247,241,232,0.38)", "rgba(247,241,232,0.62)", "rgba(250,247,240,0.9)"];

/**
 * Shoals of abstract fish that live in the water, not on the screen. Positions
 * are in section coordinates, so scrolling carries them past like the rest of
 * the page while each shoal keeps swimming its own meandering lane: cohesion,
 * alignment, separation inside a shoal, and a healthy fear of the cursor.
 * The canvas itself is a one-screen sticky layer that draws the slice in view.
 * `bands` are the lanes, as fractions of the section height.
 */
export function FishSchool({ bands = [0.14, 0.3, 0.46] }: { bands?: readonly number[] }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lanes = bands.join(",");

  useEffect(() => {
    initEnv();
    const c = canvas.current;
    const el = host.current;
    const ctx = c?.getContext("2d");
    if (!c || !el || !ctx || env.reduced) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, byTier(1.5, 1.25, 1));
      w = el.clientWidth;
      h = el.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const frame = stickyFrame(el.parentElement ?? el);
    const H = () => frame.box.height;

    const rand = seeded(11);
    const fractions = lanes.split(",").map(Number).slice(0, byTier(3, 3, 2));
    const perShoal = byTier(16, 11, 9);
    const shoals: Shoal[] = fractions.map((band, k) => {
      const dir: 1 | -1 = k % 2 ? -1 : 1;
      const cx = w * (0.2 + rand() * 0.6);
      const cy = H() * band;
      const fish = Array.from({ length: perShoal }, (_, i) => {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * 70;
        return {
          x: cx + Math.cos(a) * r * 1.7,
          y: cy + Math.sin(a) * r,
          vx: dir * (40 + rand() * 20),
          vy: (rand() - 0.5) * 16,
          s: 0.65 + rand() * 0.6,
          phase: i * 1.7 + k * 3.1,
        };
      });
      return { fish, band, dir, cruise: 46 + rand() * 22, phase: rand() * 10 };
    });

    const MARGIN = 160;
    const stop = tickWhileVisible(el, (time, dt) => {
      const height = H();
      // The pointer, in the same section coordinates as the fish.
      const px = pointer.x - frame.box.left;
      const py = pointer.y - frame.containerTop();

      for (const sh of shoals) {
        // Each shoal's lane wanders on its own slow clock, independent of the scroll.
        const lane =
          height * sh.band + Math.sin(time * 0.11 + sh.phase) * 70 + Math.sin(time * 0.037 + sh.phase * 2) * 50;
        let mx = 0;
        for (const f of sh.fish) {
          let cx = 0, cy = 0, ax = 0, ay = 0, sx = 0, sy = 0, k = 0;
          for (const o of sh.fish) {
            if (o === f) continue;
            const dx = o.x - f.x;
            const dy = o.y - f.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > 150 * 150) continue;
            k++;
            cx += o.x;
            cy += o.y;
            ax += o.vx;
            ay += o.vy;
            if (d2 < 24 * 24) {
              sx -= dx / (d2 + 1);
              sy -= dy / (d2 + 1);
            }
          }
          if (k) {
            f.vx += ((cx / k - f.x) * 0.3 + (ax / k - f.vx) * 0.9 + sx * 1500) * dt;
            f.vy += ((cy / k - f.y) * 0.3 + (ay / k - f.vy) * 0.9 + sy * 1500) * dt;
          }
          // cruise along the lane
          f.vx += (sh.dir * sh.cruise - f.vx) * 0.35 * dt;
          f.vy += ((lane - f.y) * 0.06 + Math.sin(time * 0.6 + f.phase) * 7) * dt;
          // fear
          const fx = f.x - px;
          const fy = f.y - py;
          const fd = Math.hypot(fx, fy);
          if (fd < 170) {
            const push = (1 - fd / 170) * 950;
            f.vx += (fx / (fd + 1)) * push * dt;
            f.vy += (fy / (fd + 1)) * push * dt;
          }
          const sp = Math.hypot(f.vx, f.vy);
          const max = fd < 170 ? 260 : 105;
          if (sp > max) {
            f.vx = (f.vx / sp) * max;
            f.vy = (f.vy / sp) * max;
          }
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          if (f.y < 30) f.vy += 80 * dt;
          if (f.y > height - 30) f.vy -= 80 * dt;
          mx += f.x;
        }
        // The whole shoal leaves the frame before it comes round again, so it never tears in two.
        mx /= sh.fish.length;
        const wrap = w + MARGIN * 2;
        if (sh.dir > 0 && mx > w + MARGIN) for (const f of sh.fish) f.x -= wrap;
        else if (sh.dir < 0 && mx < -MARGIN) for (const f of sh.fish) f.x += wrap;
      }

      // Draw the slice of water the sticky canvas is showing.
      const off = frame.top(h) - frame.containerTop();
      ctx.setTransform(dpr, 0, 0, dpr, 0, -off * dpr);
      ctx.clearRect(0, off, w, h);
      for (let shade = 0; shade < 3; shade++) {
        ctx.fillStyle = SHADES[shade];
        ctx.beginPath();
        for (const sh of shoals) {
          for (const f of sh.fish) {
            if (f.y < off - 30 || f.y > off + h + 30 || f.x < -30 || f.x > w + 30) continue;
            // A glint travels through the shoal as the fish turn their flanks.
            const glint = 0.5 + 0.5 * Math.sin(time * 1.4 + f.x * 0.012 + f.phase * 0.3);
            if (Math.min(2, Math.floor(glint * 3)) !== shade) continue;
            const a = Math.atan2(f.vy, f.vx);
            const L = 13 * f.s;
            const B = 4.2 * f.s;
            const wag = Math.sin(time * 9 + f.phase) * 0.35;
            const cos = Math.cos(a);
            const sin = Math.sin(a);
            const tx = (x: number, y: number) => f.x + x * cos - y * sin;
            const ty = (x: number, y: number) => f.y + x * sin + y * cos;
            ctx.moveTo(tx(L, 0), ty(L, 0));
            ctx.quadraticCurveTo(tx(0, -B * 1.6), ty(0, -B * 1.6), tx(-L * 0.7, 0), ty(-L * 0.7, 0));
            ctx.quadraticCurveTo(tx(0, B * 1.6), ty(0, B * 1.6), tx(L, 0), ty(L, 0));
            ctx.moveTo(tx(-L * 0.6, 0), ty(-L * 0.6, 0));
            ctx.lineTo(tx(-L * 1.15, -B + wag * B), ty(-L * 1.15, -B + wag * B));
            ctx.lineTo(tx(-L * 1.15, B + wag * B), ty(-L * 1.15, B + wag * B));
            ctx.closePath();
          }
        }
        ctx.fill();
      }
    });

    return () => {
      stop();
      frame.dispose();
      ro.disconnect();
    };
  }, [lanes]);

  return (
    <div ref={host} className="pointer-events-none sticky top-0 -mb-[100svh] h-[100svh]" aria-hidden="true">
      <canvas ref={canvas} className="h-full w-full" />
    </div>
  );
}
