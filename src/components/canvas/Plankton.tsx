"use client";

import { useEffect, useRef } from "react";
import { LANTERN_RADIUS_VMAX, lanternState } from "@/lib/deep";
import { byTier, env, initEnv } from "@/lib/env";
import { smoothstep } from "@/lib/math";
import { pointer } from "@/lib/pointer";
import { trackRect } from "@/lib/rect";
import { tickWhileVisible } from "@/lib/ticker";

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Gentle vortex curl angular velocity (rad/s) for liquid eddy motion. */
  spin: number;
  age: number;
  life: number;
  size: number;
  hue: 0 | 1 | 2;
  twinkle: number;
};

type Mist = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  r0: number;
  r1: number;
  alpha: number;
};

type Mote = {
  /** Viewport-relative wrapped coordinates (px). */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Depth layer 0.35 (far/tiny) … 1.25 (near/soft bokeh). */
  z: number;
  phase: number;
  drift: number;
  size: number;
};

const SPARK_SPACING = 6.5;
const MIST_SPACING = 18;
const MAX_PER_FRAME = 36;
const EDGE = 110;
const PULSE_DURATION = 1.35;

function makeGlowSprite(size: number, stops: readonly (readonly [number, string])[]) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  for (const [at, col] of stops) grad.addColorStop(at, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/**
 * Midnight underwater atmosphere + bioluminescence:
 * 1. Suspended marine snow motes that stay invisible in the dark, catch the
 *    warm-to-cool dive lantern as it passes over them, and drift aside in the wake.
 * 2. Organic bioluminescent dinoflagellates: volumetric disturbed-water mist
 *    puffs + swirling multi-hue sparks that curl in liquid eddies (no hard wire line).
 * 3. Expanding underwater pressure pulse when pressing/holding in open water.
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
    let baseLanternR = 1;

    const moteCount = byTier(115, 76, 42);
    const motes: Mote[] = [];

    const seedMotes = () => {
      motes.length = 0;
      for (let i = 0; i < moteCount; i++) {
        const z = 0.35 + Math.random() * 0.9;
        motes.push({
          x: Math.random() * Math.max(w, 1),
          y: Math.random() * Math.max(h, 1),
          vx: 0,
          vy: 0,
          z,
          phase: Math.random() * Math.PI * 2,
          drift: 0.35 + Math.random() * 0.65,
          size: (0.9 + Math.random() * 1.9) * (0.65 + 0.55 * z),
        });
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = fr.clientWidth;
      h = fr.clientHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      baseLanternR = (LANTERN_RADIUS_VMAX * Math.max(window.innerWidth, window.innerHeight)) / 100;
      if (!motes.length && w > 0 && h > 0) seedMotes();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(fr);

    // Pre-baked soft sprites: zero per-frame gradient allocations.
    const mistSprite = makeGlowSprite(64, [
      [0, "rgba(130, 218, 222, 0.42)"],
      [0.35, "rgba(76, 168, 198, 0.18)"],
      [0.7, "rgba(44, 118, 162, 0.05)"],
      [1, "rgba(44, 118, 162, 0)"],
    ]);
    const sparkSprites = [
      makeGlowSprite(32, [
        [0, "rgba(232, 252, 248, 1)"],
        [0.22, "rgba(146, 226, 222, 0.62)"],
        [0.58, "rgba(88, 186, 196, 0.16)"],
        [1, "rgba(88, 186, 196, 0)"],
      ]),
      makeGlowSprite(32, [
        [0, "rgba(186, 244, 246, 1)"],
        [0.24, "rgba(92, 198, 214, 0.58)"],
        [0.6, "rgba(56, 146, 186, 0.15)"],
        [1, "rgba(56, 146, 186, 0)"],
      ]),
      makeGlowSprite(32, [
        [0, "rgba(182, 220, 255, 1)"],
        [0.26, "rgba(86, 158, 236, 0.56)"],
        [0.62, "rgba(46, 102, 196, 0.14)"],
        [1, "rgba(46, 102, 196, 0)"],
      ]),
    ] as const;
    const moteWarm = makeGlowSprite(32, [
      [0, "rgba(255, 242, 214, 0.95)"],
      [0.3, "rgba(242, 206, 148, 0.42)"],
      [0.7, "rgba(196, 178, 146, 0.08)"],
      [1, "rgba(196, 178, 146, 0)"],
    ]);
    const moteCool = makeGlowSprite(32, [
      [0, "rgba(218, 240, 236, 0.9)"],
      [0.32, "rgba(146, 198, 204, 0.36)"],
      [0.72, "rgba(94, 154, 172, 0.06)"],
      [1, "rgba(94, 154, 172, 0)"],
    ]);

    const maxSparks = byTier(420, 270, 140);
    const maxMist = byTier(85, 55, 30);
    const sparks: Spark[] = [];
    const mists: Mist[] = [];

    let lastPX = NaN;
    let lastPY = NaN;
    let lastOff = NaN;
    let sparkCarry = 0;
    let mistCarry = 0;
    let ambient = 0.5;
    let lastPulseHandled = -99;

    const spawnSpark = (x: number, y: number, vxBase: number, vyBase: number, power: number, trail: boolean) => {
      if (sparks.length >= maxSparks) sparks.shift();
      const angle = Math.random() * Math.PI * 2;
      const spread = (trail ? 10 : 18) + Math.random() * 28 * power;
      const rPick = Math.random();
      const hue: 0 | 1 | 2 = rPick < 0.44 ? 0 : rPick < 0.78 ? 1 : 2;
      const big = Math.random() < 0.14;
      sparks.push({
        x: x + (Math.random() - 0.5) * (trail ? 24 : 20),
        y: y + (Math.random() - 0.5) * (trail ? 24 : 20),
        vx: vxBase + Math.cos(angle) * spread,
        vy: vyBase + Math.sin(angle) * spread - (3 + Math.random() * 5),
        spin: (Math.random() - 0.5) * (trail ? 3.2 : 1.6),
        age: 0,
        life: trail ? 0.75 + Math.random() * 1.15 : 1.1 + Math.random() * 1.5,
        size: (big ? 5.2 + Math.random() * 4.5 : 1.9 + Math.random() * 3.8) * (0.75 + 0.35 * power),
        hue,
        twinkle: Math.random() * Math.PI * 2,
      });
    };

    const spawnMist = (x: number, y: number, vxBase: number, vyBase: number, power: number) => {
      if (mists.length >= maxMist) mists.shift();
      const baseR = 20 + Math.random() * 24 * power;
      mists.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: vxBase * 0.45 + (Math.random() - 0.5) * 14,
        vy: vyBase * 0.45 + (Math.random() - 0.5) * 14 - 4,
        age: 0,
        life: 1.05 + Math.random() * 0.85,
        r0: baseR,
        r1: baseR * (1.8 + Math.random() * 0.8),
        alpha: Math.min(0.24, 0.085 + 0.095 * power),
      });
    };

    const stop = tickWhileVisible(section, (time, dt) => {
      if (!w || !h) return;
      const secTop = sec.top();
      const secH = sec.box.height;
      const top = Math.min(Math.max(secTop, 0), secTop + secH - h);
      const off = secTop - top;
      const edge = (y: number) => smoothstep(0, EDGE, y) * smoothstep(0, EDGE, secH - y);

      const dOff = Number.isNaN(lastOff) ? 0 : off - lastOff;
      lastOff = off;

      // Pointer stirring in section coordinates (scroll-invariant).
      const px = pointer.x;
      const py = pointer.y;
      const x = px - sec.box.left;
      const y = py - secTop;
      const inside = x >= 0 && x <= w && y >= 0 && y <= secH && py >= top && py <= top + h && (env.fine || pointer.down);
      let moveVX = 0;
      let moveVY = 0;

      if (inside) {
        if (!Number.isNaN(lastPX) && (px !== lastPX || py !== lastPY)) {
          const x0 = lastPX - sec.box.left;
          const y0 = lastPY - secTop;
          const dx = x - x0;
          const dy = y - y0;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.5) {
            const inv = 1 / dist;
            const nx = -dy * inv;
            const ny = dx * inv;
            const safeDt = Math.max(dt, 1 / 120);
            moveVX = Math.max(-240, Math.min(240, (dx / safeDt) * 0.16));
            moveVY = Math.max(-240, Math.min(240, (dy / safeDt) * 0.16));
            const power = Math.min(1.35, 0.45 + dist / 65);

            sparkCarry += dist;
            let n = 0;
            while (sparkCarry >= SPARK_SPACING && n < MAX_PER_FRAME) {
              sparkCarry -= SPARK_SPACING;
              const u = Math.max(0, 1 - sparkCarry / dist);
              const side = (n % 2 === 0 ? 1 : -1) * (12 + Math.random() * 24) * power;
              spawnSpark(
                x0 + dx * u + nx * (Math.random() - 0.5) * 14,
                y0 + dy * u + ny * (Math.random() - 0.5) * 14,
                moveVX + nx * side,
                moveVY + ny * side,
                power,
                true,
              );
              n++;
            }
            if (n === MAX_PER_FRAME) sparkCarry = 0;

            mistCarry += dist;
            let m = 0;
            while (mistCarry >= MIST_SPACING && m < 8) {
              mistCarry -= MIST_SPACING;
              const u = Math.max(0, 1 - mistCarry / dist);
              spawnMist(x0 + dx * u, y0 + dy * u, moveVX, moveVY, power);
              m++;
            }
            if (m === 8) mistCarry = 0;
          }
        }
      }
      lastPX = inside ? px : NaN;
      lastPY = inside ? py : NaN;

      // Handle fresh underwater pressure pulse from press-and-hold in Lantern.
      const now = performance.now() / 1000;
      const pulseAge = now - lanternState.pulseAt;
      const pulseActive = pulseAge >= 0 && pulseAge < PULSE_DURATION;
      if (pulseActive && lanternState.pulseAt !== lastPulseHandled) {
        lastPulseHandled = lanternState.pulseAt;
        const ox = lanternState.pulseX;
        const oy = lanternState.pulseY;
        const burst = byTier(26, 18, 10);
        for (let i = 0; i < burst; i++) {
          const a = (i / burst) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
          const sp = 35 + Math.random() * 55;
          spawnSpark(ox + Math.cos(a) * 10, oy + Math.sin(a) * 10, Math.cos(a) * sp, Math.sin(a) * sp, 1.05, true);
        }
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.random();
          spawnMist(ox + Math.cos(a) * 16, oy + Math.sin(a) * 16, Math.cos(a) * 35, Math.sin(a) * 35, 1.1);
        }
      }

      // Occasional distant ambient dinoflagellate blooms so still water stays alive.
      ambient -= dt;
      if (ambient <= 0) {
        ambient = 0.85 + Math.random() * 1.7;
        const y0 = Math.max(0, -off);
        const y1 = Math.min(secH, h - off);
        if (y1 > y0) {
          const bx = Math.random() * w;
          const by = y0 + Math.random() * (y1 - y0);
          for (let i = 0; i < 6; i++) spawnSpark(bx, by, 0, 0, 0.5, false);
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 1. Suspended Marine Snow — visible ONLY inside the dive lantern beam.
      const lx = lanternState.x;
      const ly = lanternState.y;
      const ls = lanternState.scale;
      const boost = lanternState.boost;
      const beamR = baseLanternR * 0.2 * ls;
      const beamWarmR = beamR * 0.52;
      const ptrViewX = inside ? x : -9999;
      const ptrViewY = inside ? y + off : -9999;
      const pulseP = pulseActive ? pulseAge / PULSE_DURATION : 0;
      const pulseR = pulseActive ? (1 - Math.pow(1 - pulseP, 3)) * (190 + 90 * boost) : 0;

      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        // Scroll parallax keeps marine snow suspended in the water column.
        m.y += dOff * (0.45 + 0.55 * m.z);
        // Gentle sink + slow deep-current horizontal meander.
        const sway = Math.sin(time * 0.42 * m.drift + m.phase) * 5.5 * m.z;
        m.x += (sway + m.vx) * dt;
        m.y += ((6.5 + 8.5 * m.z) + m.vy) * dt;
        m.vx *= Math.pow(0.08, dt);
        m.vy *= Math.pow(0.08, dt);

        // Soft physical wake nudge when pointer sweeps near a mote.
        if (inside && (moveVX !== 0 || moveVY !== 0)) {
          const mdx = m.x - ptrViewX;
          const mdy = m.y - ptrViewY;
          const d2 = mdx * mdx + mdy * mdy;
          if (d2 > 1 && d2 < 14400) {
            const d = Math.sqrt(d2);
            const push = (1 - d / 120) * 55 * dt * m.z;
            m.vx += (mdx / d) * push + moveVX * 0.14 * dt;
            m.vy += (mdy / d) * push + moveVY * 0.14 * dt;
          }
        }

        // Subtle outward nudge as the press-and-hold pressure wave crosses the mote.
        if (pulseActive) {
          const pdx = m.x - lanternState.pulseX;
          const pdy = m.y - (lanternState.pulseY + off);
          const pd = Math.hypot(pdx, pdy);
          const band = Math.abs(pd - pulseR);
          if (band < 28 && pd > 1) {
            const f = (1 - band / 28) * (1 - pulseP) * 90 * dt * m.z;
            m.vx += (pdx / pd) * f;
            m.vy += (pdy / pd) * f;
          }
        }

        // Wrap seamlessly around viewport edges.
        if (m.y > h + 16) m.y -= h + 32;
        else if (m.y < -16) m.y += h + 32;
        if (m.x > w + 16) m.x -= w + 32;
        else if (m.x < -16) m.x += w + 32;

        // Illumination check against the live lantern centre (section coordinates).
        const secY = m.y - off;
        const distL = Math.hypot(m.x - lx, secY - ly);
        if (distL >= beamR) continue;
        const lit = smoothstep(beamR, beamR * 0.1, distL);
        const ef = edge(secY);
        if (lit * ef < 0.015) continue;

        const glint = 0.72 + 0.28 * Math.sin(time * 1.8 * m.drift + m.phase * 2.1);
        const alpha = lit * ef * glint * (0.34 + 0.24 * m.z) * (0.9 + 0.35 * boost);
        const rad = m.size * (m.z > 0.98 ? 2.5 : 1.75);
        const useWarm = distL < beamWarmR;
        ctx.globalAlpha = Math.min(0.85, alpha);
        ctx.drawImage(useWarm ? moteWarm : moteCool, m.x - rad, m.y - rad, rad * 2, rad * 2);
      }

      // Switch to section coordinates for water-anchored bioluminescence.
      ctx.setTransform(dpr, 0, 0, dpr, 0, off * dpr);

      // 2. Soft volumetric bioluminescent mist puffs (organic wake).
      let aliveMist = 0;
      for (let i = 0; i < mists.length; i++) {
        const m = mists[i];
        m.age += dt;
        if (m.age >= m.life) continue;
        mists[aliveMist++] = m;
        const drag = Math.pow(0.22, dt);
        m.vx *= drag;
        m.vy *= drag;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const k = m.age / m.life;
        const envA = (k < 0.16 ? k / 0.16 : Math.pow(1 - (k - 0.16) / 0.84, 1.8)) * edge(m.y);
        const a = m.alpha * envA;
        if (a < 0.004) continue;
        const r = m.r0 + (m.r1 - m.r0) * Math.sqrt(k);
        ctx.globalAlpha = a;
        ctx.drawImage(mistSprite, m.x - r, m.y - r, r * 2, r * 2);
      }
      mists.length = aliveMist;

      // 3. Soft layered underwater pressure halo on press-and-hold (zero filter cost).
      if (pulseActive) {
        const fade = Math.pow(1 - pulseP, 1.75) * edge(lanternState.pulseY);
        if (fade > 0.01) {
          const rings: readonly [number, string][] = [
            [18 * (1 - 0.35 * pulseP), `rgba(110, 198, 212, ${(0.07 * fade).toFixed(3)})`],
            [7 * (1 - 0.35 * pulseP), `rgba(176, 232, 232, ${(0.12 * fade).toFixed(3)})`],
            [1.4, `rgba(232, 248, 244, ${(0.18 * fade).toFixed(3)})`],
          ];
          for (const [lw, stroke] of rings) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.arc(lanternState.pulseX, lanternState.pulseY, pulseR, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // 4. Organic swirling dinoflagellate sparks.
      let aliveSparks = 0;
      for (let i = 0; i < sparks.length; i++) {
        const p = sparks[i];
        p.age += dt;
        if (p.age >= p.life) continue;
        sparks[aliveSparks++] = p;

        // Rotate velocity gently by spin for natural fluid eddy curl, then apply water drag.
        const da = p.spin * dt;
        const cs = Math.cos(da);
        const sn = Math.sin(da);
        const drag = Math.pow(0.16, dt);
        const nvx = (p.vx * cs - p.vy * sn) * drag;
        const nvy = (p.vx * sn + p.vy * cs) * drag;
        p.vx = nvx;
        p.vy = nvy;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const k = p.age / p.life;
        // Quick organic bioluminescent flare, shimmering slow decay.
        const envA = (k < 0.1 ? k / 0.1 : Math.pow(1 - (k - 0.1) / 0.9, 2.1)) * edge(p.y);
        const twinkle = 0.78 + 0.22 * Math.sin(time * 7.5 + p.twinkle);
        const a = envA * twinkle;
        if (a < 0.01) continue;
        const s = p.size * (0.55 + 0.45 * envA);
        ctx.globalAlpha = a * 0.82;
        ctx.drawImage(sparkSprites[p.hue], p.x - s, p.y - s, s * 2, s * 2);
      }
      sparks.length = aliveSparks;

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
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
