"use client";

import { useEffect, useRef } from "react";
import { env, initEnv } from "@/lib/env";
import { pointer } from "@/lib/pointer";
import { stickyFrame } from "@/lib/rect";
import { surf } from "@/lib/surf";
import { tickWhileVisible } from "@/lib/ticker";

type Print = { x: number; y: number; a: number; side: 1 | -1; born: number; gone: number };

const STRIDE = 44;
const MAX = 70;

/**
 * Walk the cursor (or a finger) across the sand and it leaves footprints.
 * Whatever the swash (see Surf) reaches is smoothed away. The canvas only
 * redraws while something is changing.
 */
export function Footprints() {
  const host = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    initEnv();
    const c = canvas.current;
    const el = host.current;
    const ly = layer.current;
    const ctx = c?.getContext("2d");
    if (!c || !el || !ly || !ctx) return;

    // h is the beach (section) height; the canvas itself is only one screen tall (vh).
    let w = 0;
    let h = 0;
    let vh = 0;
    let dpr = 1;
    let idle = true;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = el.clientWidth;
      h = el.clientHeight;
      vh = ly.clientHeight;
      c.width = w * dpr;
      c.height = vh * dpr;
      idle = false;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    if (env.reduced) return () => ro.disconnect();

    let prints: Print[] = [];
    let lastX = NaN;
    let lastY = NaN;
    let acc = 0;
    let side: 1 | -1 = 1;
    const frame = stickyFrame(el);
    let lastOff = NaN;
    const stop = tickWhileVisible(el, (time) => {
      // Lay prints along the pointer's path while it's over the sand.
      const x = pointer.x - frame.box.left;
      const y = pointer.y - frame.containerTop();
      const inside = x >= 0 && y >= 0 && x <= w && y <= h && (env.fine || pointer.down);
      if (inside) {
        if (Number.isNaN(lastX)) {
          lastX = x;
          lastY = y;
        }
        const dx = x - lastX;
        const dy = y - lastY;
        acc += Math.hypot(dx, dy);
        if (acc > STRIDE) {
          acc = 0;
          side = side === 1 ? -1 : 1;
          prints.push({ x, y, a: Math.atan2(dy, dx), side, born: time, gone: 0 });
          if (prints.length > MAX) prints.shift();
          idle = false;
        }
        lastX = x;
        lastY = y;
      } else {
        lastX = NaN;
      }

      // The swash smooths away whatever it runs over.
      for (const p of prints) {
        if (!p.gone && p.y < surf.edgeAt(p.x)) {
          p.gone = time;
          idle = false;
        }
      }

      // Where the one-screen canvas sits on the beach right now.
      const off = frame.top(vh) - frame.containerTop();
      if (off !== lastOff) {
        lastOff = off;
        idle = false;
      }
      if (idle) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, -off * dpr);
      ctx.clearRect(0, off, w, vh);
      let alive = 0;
      for (const p of prints) {
        const age = time - p.born;
        const fade = p.gone ? Math.max(0, 1 - (time - p.gone) / 0.6) : Math.max(0, 1 - age / 14);
        if (fade <= 0) continue;
        alive++;
        if (p.y < off - 30 || p.y > off + vh + 30) continue;
        const ox = Math.cos(p.a + Math.PI / 2) * 9 * p.side;
        const oy = Math.sin(p.a + Math.PI / 2) * 9 * p.side;
        ctx.save();
        ctx.translate(p.x + ox, p.y + oy);
        ctx.rotate(p.a + Math.PI / 2);
        ctx.globalAlpha = fade * Math.min(1, age / 0.25);
        ctx.fillStyle = "rgba(120, 96, 64, 0.22)";
        ctx.beginPath();
        ctx.ellipse(0, -5, 5.2, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 9, 3.8, 4.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 250, 240, 0.35)";
        ctx.beginPath();
        ctx.ellipse(-1.2, -6.5, 2, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      prints = prints.filter((p) => !(p.gone && time - p.gone > 0.6));
      if (!alive) idle = true;
    });

    return () => {
      stop();
      frame.dispose();
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={host} className="clip-box absolute inset-0" data-cursor-hint="Walk">
      <div ref={layer} className="pointer-events-none sticky top-0 h-[100svh]" aria-hidden="true">
        <canvas ref={canvas} className="h-full w-full" />
      </div>
    </div>
  );
}
