"use client";

import { useEffect, useRef } from "react";
import { env, initEnv } from "@/lib/env";
import { pointer } from "@/lib/pointer";
import { lanternState } from "@/lib/deep";
import { smoothstep } from "@/lib/math";
import { trackRect } from "@/lib/rect";
import { tickWhileVisible } from "@/lib/ticker";

const INTERACTIVE = "button, a, [role='button'], input, summary, label, select, textarea";

/**
 * Darkness with one living hole in it. The hole is a pre-painted radial
 * gradient on a huge layer that moves and breathes purely on the compositor
 * (transform-only). Holding the pointer anywhere in the open water focuses
 * and warms the dive lamp while sending out a soft pressure pulse.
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
    let holding = false;
    let boost = 0;

    const onDown = (e: PointerEvent) => {
      if (e.button > 0) return;
      if ((e.target as Element | null)?.closest(INTERACTIVE)) return;
      const top = rect.top();
      const px = e.clientX - rect.box.left;
      const py = e.clientY - top;
      const { width, height } = rect.box;
      if (px < 0 || py < 0 || px > width || py > height) return;
      holding = true;
      idle = 0;
      if (!env.reduced) {
        lanternState.pulseAt = performance.now() / 1000;
        lanternState.pulseX = px;
        lanternState.pulseY = py;
      }
    };
    const onUp = () => {
      holding = false;
    };

    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    window.addEventListener("blur", onUp);

    const stop = tickWhileVisible(el, (time, dt) => {
      const top = rect.top();
      const { width, height } = rect.box;
      const px = pointer.x - rect.box.left;
      const py = pointer.y - top;
      const inside = px >= 0 && py >= 0 && px <= width && py <= height;
      const moved = px !== lastPX || py !== lastPY;
      lastPX = px;
      lastPY = py;
      if (!inside) holding = false;
      // A mouse inside the zone always holds the lantern; a finger holds it for a while after touching.
      if (inside && (env.fine || holding || (moved && pointer.down))) idle = 0;
      else idle += dt;

      let tx: number;
      let ty: number;
      const visTop = Math.max(0, -top);
      const visH = Math.min(height, window.innerHeight - Math.max(0, top));
      if (idle < 2.5 && inside) {
        tx = px;
        ty = py;
      } else {
        // Wander lazily within the visible part of the section like a searching diver.
        const t = env.reduced ? 0 : time;
        tx = width * (0.5 + 0.3 * Math.sin(t * 0.23) * Math.cos(t * 0.11));
        ty = visTop + visH * (0.5 + 0.28 * Math.sin(t * 0.17 + 1.3));
      }
      // Slightly silkier fluid inertia so the beam feels carried through deep water.
      const follow = idle < 2.5 ? (holding ? 8.5 : 6.2) : 1.15;
      const k = 1 - Math.exp(-dt * follow);
      x += (tx - x) * k;
      y += (ty - y) * k;
      // Never let the hole lag far outside the screen, or the dark layer's edge could show.
      y = Math.min(Math.max(y, visTop - visH * 0.2), visTop + visH * 1.2);

      // Press-and-hold focus boost + gentle organic lantern breathing.
      const targetBoost = holding && inside ? 1 : 0;
      boost += (targetBoost - boost) * (1 - Math.exp(-dt * (targetBoost ? 4.8 : 2.6)));
      const breath = env.reduced
        ? 0
        : 0.022 * Math.sin(time * 1.15) + 0.01 * Math.sin(time * 2.7 + 1.4);
      const scale = 1 + breath + 0.26 * boost;

      // Keep the creatures canvas and marine snow synchronized with this exact point & scale.
      lanternState.x = x;
      lanternState.y = y;
      lanternState.scale = scale;
      lanternState.boost = boost;

      const xStr = x.toFixed(1);
      const yStr = y.toFixed(1);
      d.style.transform = `translate3d(${xStr}px, ${yStr}px, 0) translate(-50%, -50%) scale(${scale.toFixed(4)})`;
      const warmScale = 1 + breath * 1.4 + 0.34 * boost;
      wm.style.transform = `translate3d(${xStr}px, ${yStr}px, 0) translate(-50%, -50%) scale(${warmScale.toFixed(4)})`;

      // Fade the glow cleanly before the zone's top/bottom edges; brighten softly when focused.
      const edgeFade = smoothstep(0, 220, y) * smoothstep(0, 220, height - y);
      const shimmer = env.reduced ? 1 : 0.94 + 0.06 * Math.sin(time * 1.9 + 0.5);
      const w = Math.round(edgeFade * shimmer * (0.86 + 0.34 * boost) * 100) / 100;
      if (w !== warmth) {
        warmth = w;
        wm.style.opacity = String(Math.min(1.25, w));
      }
    });

    return () => {
      stop();
      rect.dispose();
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
      lanternState.x = lanternState.y = -9999;
      lanternState.scale = 1;
      lanternState.boost = 0;
    };
  }, []);

  return (
    <div ref={host} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
      <div ref={dark} className="lantern absolute left-0 top-0" />
      <div ref={warm} className="lantern-warm absolute left-0 top-0" style={{ opacity: 0 }} />
    </div>
  );
}
