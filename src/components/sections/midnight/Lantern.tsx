"use client";

import { useEffect, useRef } from "react";
import { env, initEnv } from "@/lib/env";
import { pointer } from "@/lib/pointer";
import { lanternState } from "@/lib/deep";
import { smoothstep } from "@/lib/math";
import { trackRect } from "@/lib/rect";
import { tickWhileVisible } from "@/lib/ticker";

/**
 * Darkness with one hole in it. The hole is a pre-painted radial gradient on a
 * huge layer that only ever moves by transform, so it never repaints. It
 * follows the cursor or finger; left alone, it drifts like a searching diver.
 */
export function Lantern() {
  const host = useRef<HTMLDivElement>(null);
  const dark = useRef<HTMLDivElement>(null);
  const warm = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initEnv();
    const el = host.current;
    const d = dark.current;
    const wm = warm.current;
    if (!el || !d || !wm) return;
    const rect = trackRect(el);
    let x = rect.box.width * 0.5;
    let y = rect.box.height * 0.4;
    let idle = 99;
    let lastPX = NaN;
    let lastPY = NaN;
    let warmth = -1;

    const stop = tickWhileVisible(el, (time, dt) => {
      const top = rect.top();
      const { width, height } = rect.box;
      const px = pointer.x - rect.box.left;
      const py = pointer.y - top;
      const inside = px >= 0 && py >= 0 && px <= width && py <= height;
      const moved = px !== lastPX || py !== lastPY;
      lastPX = px;
      lastPY = py;
      // A mouse inside the zone always holds the lantern; a finger holds it for a while after touching.
      if (inside && (env.fine || (moved && pointer.down))) idle = 0;
      else idle += dt;

      let tx: number;
      let ty: number;
      const visTop = Math.max(0, -top);
      const visH = Math.min(height, window.innerHeight - Math.max(0, top));
      if (idle < 2.5 && inside) {
        tx = px;
        ty = py;
      } else {
        // Wander within the visible part of the section.
        const t = env.reduced ? 0 : time;
        tx = width * (0.5 + 0.3 * Math.sin(t * 0.23) * Math.cos(t * 0.11));
        ty = visTop + visH * (0.5 + 0.28 * Math.sin(t * 0.17 + 1.3));
      }
      const k = 1 - Math.exp(-dt * (idle < 2.5 ? 7 : 1.2));
      x += (tx - x) * k;
      // Never let the hole lag far outside the screen, or the dark layer's edge could show.
      y += (ty - y) * k;
      y = Math.min(Math.max(y, visTop - visH * 0.2), visTop + visH * 1.2);
      // The creatures canvas lights and masks the animals from this same point.
      lanternState.x = x;
      lanternState.y = y;
      const move = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      d.style.transform = move;
      wm.style.transform = move;
      // The warm glow would be cut off by the zone's edge; let it fade out before it gets there.
      const w = Math.round(smoothstep(0, 200, y) * smoothstep(0, 200, height - y) * 100) / 100;
      if (w !== warmth) {
        warmth = w;
        wm.style.opacity = String(w);
      }
    });

    return () => {
      stop();
      rect.dispose();
      lanternState.x = lanternState.y = -9999;
    };
  }, []);

  return (
    <div ref={host} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
      <div ref={dark} className="lantern absolute left-0 top-0" />
      <div ref={warm} className="lantern-warm absolute left-0 top-0" style={{ opacity: 0 }} />
    </div>
  );
}
