"use client";

import { useEffect, useRef } from "react";
import { byTier, env, initEnv } from "@/lib/env";
import { smoothstep } from "@/lib/math";
import { oceanState } from "@/lib/ocean-state";
import { pointer } from "@/lib/pointer";
import { trackRect } from "@/lib/rect";
import { tickWhileVisible } from "@/lib/ticker";

type Bubble = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  wobble: number;
  wobbleSpeed: number;
  phase: number;
  alpha: number;
  ambient: boolean;
};

type Mote = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  size: number;
  phase: number;
  warm: boolean;
};

type Fish = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  depth: number;
  phase: number;
};

const INTERACTIVE = "button, a, [role='button'], input, summary";

/** Pre-renders a realistic translucent underwater air bubble with specular rim & crescent glint. */
function makeBubbleSprite() {
  const s = 64;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d")!;
  const half = s / 2;
  const r = 27;

  // Soft interior glass sheen (translucent center, brighter refracted rim).
  const body = g.createRadialGradient(half - 6, half - 6, 2, half, half, r);
  body.addColorStop(0, "rgba(255, 255, 255, 0.16)");
  body.addColorStop(0.55, "rgba(205, 240, 238, 0.05)");
  body.addColorStop(0.84, "rgba(225, 248, 246, 0.28)");
  body.addColorStop(1, "rgba(247, 241, 232, 0.56)");
  g.fillStyle = body;
  g.beginPath();
  g.arc(half, half, r, 0, Math.PI * 2);
  g.fill();

  // Delicate razor rim.
  g.strokeStyle = "rgba(247, 241, 232, 0.52)";
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(half, half, r - 0.5, 0, Math.PI * 2);
  g.stroke();

  // Crisp top-left sun specular crescent.
  g.fillStyle = "rgba(255, 252, 242, 0.92)";
  g.beginPath();
  g.ellipse(half - 9, half - 10, 6.5, 3.4, -0.72, 0, Math.PI * 2);
  g.fill();

  // Subtle warm caustic bounce on the lower-right inner edge.
  g.fillStyle = "rgba(182, 234, 228, 0.45)";
  g.beginPath();
  g.ellipse(half + 9, half + 11, 5, 2.2, -0.65, 0, Math.PI * 2);
  g.fill();

  return c;
}

function makeMoteSprite(rgbaCore: string, rgbaEdge: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 24;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(12, 12, 0, 12, 12, 12);
  grad.addColorStop(0, rgbaCore);
  grad.addColorStop(0.42, rgbaEdge);
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 24, 24);
  return c;
}

/**
 * Living underwater atmosphere for 04 · Selam:
 * - Translucent glass dive bubbles that rush upward on submersion, wobble lazily,
 *   part gently around the cursor, and burst in delicate clusters on click.
 * - Sunlit suspended sea motes drifting through the diagonal light shafts.
 * - Ethereal, distant silhouettes of a calm shallow-water fish school gliding far behind.
 */
export function DiveAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    initEnv();
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    const section = cv?.closest("section");
    if (!cv || !ctx || !section) return;
    const sec = trackRect(section);

    let w = 0;
    let h = 0;
    let dpr = 1;

    const bubbleSprite = makeBubbleSprite();
    const moteWarm = makeMoteSprite("rgba(255, 246, 214, 0.92)", "rgba(232, 212, 158, 0.28)");
    const moteCool = makeMoteSprite("rgba(220, 248, 244, 0.88)", "rgba(154, 216, 214, 0.24)");

    const ambientBubbleCount = byTier(32, 22, 14);
    const maxBubbles = byTier(115, 76, 44);
    const moteCount = byTier(84, 54, 30);
    const fishCount = byTier(10, 7, 5);

    const bubbles: Bubble[] = [];
    const motes: Mote[] = [];
    const school: Fish[] = [];

    const makeAmbientBubble = (randomY: boolean): Bubble => {
      const r = 1.6 + Math.pow(Math.random(), 2.2) * 11;
      return {
        x: Math.random() * Math.max(w, 1),
        y: randomY ? Math.random() * Math.max(h, 1) : h + 10 + Math.random() * 80,
        vx: 0,
        vy: -(24 + r * 5.2 + Math.random() * 18),
        r,
        wobble: 10 + Math.random() * 20,
        wobbleSpeed: 1.4 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.45,
        ambient: true,
      };
    };

    const spawnBurstBubble = (x: number, y: number, spread: number, boostVy: number) => {
      if (bubbles.length >= maxBubbles) {
        const idx = bubbles.findIndex((b) => !b.ambient);
        if (idx >= 0) bubbles.splice(idx, 1);
      }
      const r = 1.4 + Math.pow(Math.random(), 2.1) * 9.5;
      bubbles.push({
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread * 0.7,
        vx: (Math.random() - 0.5) * 44,
        vy: -(boostVy + r * 6 + Math.random() * 42),
        r,
        wobble: 12 + Math.random() * 24,
        wobbleSpeed: 1.8 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.55 + Math.random() * 0.4,
        ambient: false,
      });
    };

    const seed = () => {
      bubbles.length = 0;
      for (let i = 0; i < ambientBubbleCount; i++) bubbles.push(makeAmbientBubble(true));

      motes.length = 0;
      for (let i = 0; i < moteCount; i++) {
        const z = 0.4 + Math.random() * 0.9;
        motes.push({
          x: Math.random() * Math.max(w, 1),
          y: Math.random() * Math.max(h, 1),
          vx: 0,
          vy: 0,
          z,
          size: (0.9 + Math.random() * 1.8) * (0.7 + 0.45 * z),
          phase: Math.random() * Math.PI * 2,
          warm: Math.random() < 0.42,
        });
      }

      school.length = 0;
      const bandY = h * 0.62;
      for (let i = 0; i < fishCount; i++) {
        const depth = 0.55 + Math.random() * 0.45;
        school.push({
          x: w * (0.12 + Math.random() * 0.76),
          y: bandY + (Math.random() - 0.5) * h * 0.44,
          vx: (16 + Math.random() * 14) * depth,
          vy: (Math.random() - 0.5) * 3,
          len: (16 + Math.random() * 14) * depth,
          depth,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      if (!motes.length && w > 0 && h > 0) seed();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    // Clicking open submerged water releases a gentle pearl cluster of rising bubbles.
    const onDown = (e: PointerEvent) => {
      if (env.reduced || e.button > 0 || oceanState.dive < 0.22) return;
      if ((e.target as Element | null)?.closest(INTERACTIVE)) return;
      const top = sec.top();
      const px = e.clientX - sec.box.left;
      const py = e.clientY - top;
      if (px < 0 || py < 0 || px > w || py > h) return;
      const n = byTier(11, 8, 5);
      for (let i = 0; i < n; i++) spawnBurstBubble(px, py, 28, 38);
    };
    window.addEventListener("pointerdown", onDown, { passive: true });

    let lastDive = oceanState.dive;
    let lastPX = NaN;
    let lastPY = NaN;
    let drawnStill = false;

    const drawFish = (f: Fish, t: number, vis: number) => {
      const a = (0.075 + 0.085 * f.depth) * vis;
      if (a < 0.008) return;
      const angle = Math.atan2(f.vy, f.vx);
      const len = f.len;
      const halfH = len * 0.21;
      const wag = Math.sin(t * (4.2 + f.depth * 1.4) + f.phase) * len * 0.14;

      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(angle);
      ctx.fillStyle = `rgba(8, 34, 42, ${a.toFixed(3)})`;
      ctx.beginPath();
      // Fusiform body facing +x
      ctx.moveTo(len * 0.5, 0);
      ctx.quadraticCurveTo(len * 0.12, -halfH, -len * 0.36, wag * 0.45);
      ctx.lineTo(-len * 0.62, -halfH * 0.85 + wag);
      ctx.quadraticCurveTo(-len * 0.5, wag * 0.7, -len * 0.62, halfH * 0.85 + wag);
      ctx.lineTo(-len * 0.36, wag * 0.45);
      ctx.quadraticCurveTo(len * 0.12, halfH, len * 0.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const stop = tickWhileVisible(section, (time, dt) => {
      if (!w || !h) return;
      const dive = oceanState.dive;
      const submerged = env.reduced ? 1 : smoothstep(0.14, 0.58, dive);
      if (submerged < 0.005) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, cv.width, cv.height);
        lastDive = dive;
        return;
      }
      if (env.reduced && drawnStill) return;

      const top = sec.top();
      const px = pointer.x - sec.box.left;
      const py = pointer.y - top;
      const inside = px >= 0 && py >= 0 && px <= w && py <= h;
      let moveVX = 0;
      let moveVY = 0;
      if (inside && !Number.isNaN(lastPX)) {
        const safeDt = Math.max(dt, 1 / 120);
        moveVX = Math.max(-220, Math.min(220, ((px - lastPX) / safeDt) * 0.18));
        moveVY = Math.max(-220, Math.min(220, ((py - lastPY) / safeDt) * 0.18));
      }
      lastPX = inside ? px : NaN;
      lastPY = inside ? py : NaN;

      // Plunge surge: crossing the surface wakes a natural curtain of aerated bubbles.
      const diveDelta = Math.abs(dive - lastDive);
      lastDive = dive;
      if (!env.reduced && dive > 0.14 && dive < 0.68 && diveDelta > 0.002) {
        const count = Math.min(6, Math.ceil(diveDelta * 140));
        for (let i = 0; i < count; i++) {
          spawnBurstBubble(Math.random() * w, h * (0.25 + Math.random() * 0.7), 20, 55);
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 1. Ethereal distant shallow fish silhouettes.
      const fishVis = smoothstep(0.32, 0.72, submerged);
      if (fishVis > 0.01) {
        for (let i = 0; i < school.length; i++) {
          const f = school[i];
          if (!env.reduced) {
            if (inside) {
              const dx = f.x - px;
              const dy = f.y - py;
              const d = Math.hypot(dx, dy);
              if (d < 150 && d > 1) {
                const steer = (1 - d / 150) * 28 * dt;
                f.vy += (dy / d) * steer;
              }
            }
            const targetVy = Math.sin(time * 0.45 + f.phase) * 5;
            f.vy += (targetVy - f.vy) * Math.min(1, dt * 1.4);
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            if (f.x > w + f.len * 2) {
              f.x = -f.len * 2;
              f.y = h * (0.26 + Math.random() * 0.56);
            }
            if (f.y < h * 0.15) f.vy += 10 * dt;
            if (f.y > h * 0.88) f.vy -= 10 * dt;
          }
          drawFish(f, env.reduced ? 1.5 : time, fishVis);
        }
      }

      // 2. Sunlit suspended sea motes.
      ctx.globalCompositeOperation = "lighter";
      const moteVis = smoothstep(0.2, 0.65, submerged);
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (!env.reduced) {
          const driftX = Math.sin(time * 0.35 + m.phase) * 7 * m.z;
          const driftY = Math.cos(time * 0.28 + m.phase * 1.3) * 4 * m.z - 2.5;
          m.x += (driftX + m.vx) * dt;
          m.y += (driftY + m.vy) * dt;
          m.vx *= Math.pow(0.1, dt);
          m.vy *= Math.pow(0.1, dt);

          if (inside && (moveVX !== 0 || moveVY !== 0)) {
            const dx = m.x - px;
            const dy = m.y - py;
            const d2 = dx * dx + dy * dy;
            if (d2 > 1 && d2 < 14400) {
              const d = Math.sqrt(d2);
              const f = (1 - d / 120) * 60 * dt * m.z;
              m.vx += (dx / d) * f + moveVX * 0.15 * dt;
              m.vy += (dy / d) * f + moveVY * 0.15 * dt;
            }
          }
          if (m.x > w + 12) m.x -= w + 24;
          else if (m.x < -12) m.x += w + 24;
          if (m.y > h + 12) m.y -= h + 24;
          else if (m.y < -12) m.y += h + 24;
        }
        const lightFalloff = 1 - (m.y / h) * 0.55;
        const glint = 0.6 + 0.4 * Math.sin((env.reduced ? 1 : time) * 1.6 + m.phase * 2);
        const a = moteVis * lightFalloff * glint * (0.24 + 0.26 * m.z);
        if (a < 0.015) continue;
        const rad = m.size * 2.1;
        ctx.globalAlpha = a;
        ctx.drawImage(m.warm ? moteWarm : moteCool, m.x - rad, m.y - rad, rad * 2, rad * 2);
      }

      // 3. Organic glass dive bubbles.
      ctx.globalCompositeOperation = "source-over";
      let alive = 0;
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        if (!env.reduced) {
          const wob = Math.sin(time * b.wobbleSpeed + b.phase) * b.wobble;
          b.x += (wob + b.vx) * dt;
          b.y += b.vy * dt;
          b.vx *= Math.pow(0.14, dt);

          if (inside && (moveVX !== 0 || moveVY !== 0)) {
            const dx = b.x - px;
            const dy = b.y - py;
            const d2 = dx * dx + dy * dy;
            if (d2 > 1 && d2 < 16900) {
              const d = Math.sqrt(d2);
              const f = (1 - d / 130) * 95 * dt;
              b.vx += (dx / d) * f + moveVX * 0.22 * dt;
              b.vy += (dy / d) * f * 0.35;
            }
          }

          if (b.y < -b.r * 3) {
            if (b.ambient) {
              Object.assign(b, makeAmbientBubble(false));
            } else {
              continue;
            }
          }
          if (b.x < -b.r * 3) b.x = w + b.r * 2;
          else if (b.x > w + b.r * 3) b.x = -b.r * 2;
        }
        bubbles[alive++] = b;

        const edgeFade = smoothstep(0, 60, b.y) * smoothstep(h + 20, h - 50, b.y);
        const a = b.alpha * submerged * edgeFade;
        if (a < 0.015) continue;
        // Subtle buoyant squash-stretch as the bubble wobbles upward.
        const stretch = env.reduced ? 1 : 1 + 0.055 * Math.sin(time * b.wobbleSpeed * 2 + b.phase);
        const rx = b.r * stretch;
        const ry = b.r / stretch;
        ctx.globalAlpha = a;
        ctx.drawImage(bubbleSprite, b.x - rx, b.y - ry, rx * 2, ry * 2);
      }
      bubbles.length = alive;
      ctx.globalAlpha = 1;
      if (env.reduced) drawnStill = true;
    });

    return () => {
      stop();
      sec.dispose();
      ro.disconnect();
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 block h-full w-full" aria-hidden="true" />;
}
