"use client";

import { useEffect, useRef } from "react";
import { byTier, env, initEnv } from "@/lib/env";
import { smoothstep } from "@/lib/math";
import { pointer } from "@/lib/pointer";
import { trackRect } from "@/lib/rect";
import { tickWhileVisible } from "@/lib/ticker";

type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number };
/** A point of the wake, in section coordinates; `brk` starts a new stroke. */
type Wake = { x: number; y: number; t: number; brk: boolean };

/** One spark every this many px of pointer travel, so fast strokes never break up. */
const SPACING = 7;
const MAX_PER_FRAME = 40;
/** How long the glowing wake lingers behind the pointer (s). */
const WAKE_LIFE = 1.4;
/** Light fades out over this many px at the section's top and bottom edges. */
const EDGE = 90;
const WAKE_RGB = "rgb(150, 214, 204)";

/**
 * Dinoflagellates: disturb the water and it answers with a soft glowing wake
 * and sparks that flare and fade. Everything lives in section coordinates, so
 * light stays in the water while you scroll. The canvas is one screen tall and
 * sticks inside a full-height wrapper (no padding), so it reaches the
 * section's very edges, where the light fades instead of being cut off.
 * Nothing is drawn once the wake and every spark have gone out.
 */
export function Plankton() {
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    initEnv();
    const el = host.current;
    const fr = frame.current;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    const section = el?.parentElement;
    if (!el || !fr || !c || !ctx || !section || env.reduced) return;
    const sec = trackRect(section);

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = fr.clientWidth;
      h = fr.clientHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(fr);

    // One soft glow, rendered once and stamped for every spark.
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const sctx = sprite.getContext("2d")!;
    const g = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(214, 240, 232, 1)");
    g.addColorStop(0.25, "rgba(150, 214, 204, 0.55)");
    g.addColorStop(1, "rgba(120, 190, 186, 0)");
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 32, 32);

    const max = byTier(360, 240, 120);
    const pool: Spark[] = [];
    const wake: Wake[] = [];
    let lastPX = NaN;
    let lastPY = NaN;
    let carry = 0;
    let ambient = 0;
    let drawn = false;

    const spawn = (x: number, y: number, power: number, trail: boolean) => {
      if (pool.length >= max) pool.shift();
      const a = Math.random() * Math.PI * 2;
      const sp = (8 + Math.random() * 30) * power;
      pool.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 6,
        age: 0,
        life: trail ? 0.6 + Math.random() * 0.7 : 0.9 + Math.random() * 1.4,
        size: trail ? 3 + Math.random() * 6 * power : 4 + Math.random() * 8 * power,
      });
    };

    const stop = tickWhileVisible(section, (time, dt) => {
      const secTop = sec.top();
      const secH = sec.box.height;
      // Viewport top of the sticky frame, and section → canvas offset.
      const top = Math.min(Math.max(secTop, 0), secTop + secH - h);
      const off = secTop - top;
      const edge = (y: number) => smoothstep(0, EDGE, y) * smoothstep(0, EDGE, secH - y);

      // Only the pointer's own movement stirs the water (scrolling past a still pointer doesn't).
      const px = pointer.x;
      const py = pointer.y;
      const x = px - sec.box.left;
      const y = py - secTop;
      const inside = x >= 0 && x <= w && y >= 0 && y <= secH && py >= top && py <= top + h && (env.fine || pointer.down);
      if (inside) {
        if (Number.isNaN(lastPX)) {
          wake.push({ x, y, t: time, brk: true });
        } else if (px !== lastPX || py !== lastPY) {
          // The previous screen position, mapped with this frame's scroll.
          const x0 = lastPX - sec.box.left;
          const y0 = lastPY - secTop;
          const dx = x - x0;
          const dy = y - y0;
          const dist = Math.hypot(dx, dy);
          wake.push({ x, y, t: time, brk: false });
          const power = Math.min(1.3, 0.5 + dist / 70);
          carry += dist;
          let n = 0;
          while (carry >= SPACING && n < MAX_PER_FRAME) {
            carry -= SPACING;
            const t = dist > 0 ? 1 - carry / dist : 1;
            spawn(x0 + dx * Math.max(0, t), y0 + dy * Math.max(0, t), power, true);
            n++;
          }
          if (n === MAX_PER_FRAME) carry = 0;
        }
      }
      lastPX = inside ? px : NaN;
      lastPY = inside ? py : NaN;

      // Now and then the water flickers on its own, so touch screens see it too.
      ambient -= dt;
      if (ambient <= 0) {
        ambient = 0.7 + Math.random() * 1.6;
        const y0 = Math.max(0, -off);
        const y1 = Math.min(secH, h - off);
        if (y1 > y0) {
          const bx = Math.random() * w;
          const by = y0 + Math.random() * (y1 - y0);
          for (let i = 0; i < 7; i++) spawn(bx, by, 0.5, false);
        }
      }

      while (wake.length && time - wake[0].t > WAKE_LIFE) wake.shift();
      if (wake.length && wake[0].brk === false) wake[0].brk = true;

      if (!pool.length && wake.length < 2) {
        if (drawn) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, c.width, c.height);
          drawn = false;
        }
        return;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, off * dpr);
      ctx.clearRect(0, -off, w, h);

      // The wake: a tapered ribbon through the midpoints, faded by age and at the edges.
      if (wake.length > 1) {
        ctx.strokeStyle = WAKE_RGB;
        ctx.lineCap = "butt";
        ctx.lineJoin = "round";
        for (const [width, alpha] of [
          [14, 0.09],
          [2.4, 0.5],
        ] as const) {
          for (let i = 1; i < wake.length; i++) {
            const p = wake[i];
            if (p.brk) continue;
            const a = wake[i - 1];
            const b = wake[i + 1] && !wake[i + 1].brk ? wake[i + 1] : null;
            const fade = Math.pow(1 - (time - p.t) / WAKE_LIFE, 1.2);
            const k = alpha * fade * edge(p.y);
            if (k < 0.004) continue;
            ctx.globalAlpha = k;
            ctx.lineWidth = width * (0.35 + 0.65 * fade);
            ctx.beginPath();
            ctx.moveTo(a.brk || i === 1 ? a.x : (a.x + p.x) / 2, a.brk || i === 1 ? a.y : (a.y + p.y) / 2);
            if (b) ctx.quadraticCurveTo(p.x, p.y, (p.x + b.x) / 2, (p.y + b.y) / 2);
            else ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
        }
      }

      ctx.globalCompositeOperation = "lighter";
      let alive = 0;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        p.age += dt;
        if (p.age >= p.life) continue;
        pool[alive++] = p;
        p.vx *= Math.pow(0.18, dt);
        p.vy *= Math.pow(0.18, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const k = p.age / p.life;
        // flare fast, fade slow
        const a = (k < 0.12 ? k / 0.12 : Math.pow(1 - (k - 0.12) / 0.88, 2)) * edge(p.y);
        if (a < 0.01) continue;
        const s = p.size * (0.6 + 0.4 * a);
        ctx.globalAlpha = a * 0.75;
        ctx.drawImage(sprite, p.x - s, p.y - s, s * 2, s * 2);
      }
      pool.length = alive;
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      drawn = true;
    });

    return () => {
      stop();
      sec.dispose();
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={host} className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
      <div ref={frame} className="sticky top-0 h-[100svh] w-full">
        <canvas ref={canvas} className="block h-full w-full" />
      </div>
    </div>
  );
}
