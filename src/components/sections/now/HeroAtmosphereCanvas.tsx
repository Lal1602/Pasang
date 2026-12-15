"use client";

import { useEffect, useRef } from "react";
import { loadAndDecodePasangAsset } from "@/lib/asset-preloader";
import { byTier, env, initEnv } from "@/lib/env";
import { clamp, lerp } from "@/lib/math";
import { oceanState } from "@/lib/ocean-state";
import { pointer } from "@/lib/pointer";
import { scroll } from "@/lib/scroll";
import { getSky } from "@/lib/sky-store";
import { addTick } from "@/lib/ticker";

type Bird = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  phase: number;
  flapSpeed: number;
  glideTimer: number;
  depth: number;
};

type MistDroplet = {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
  phase: number;
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  bio: boolean;
};

type WindWisp = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  len: number;
  curve: number;
  strength: number;
};

type MistSprites = {
  night: HTMLCanvasElement;
  twilight: HTMLCanvasElement;
  day: HTMLCanvasElement;
};

function makeTintedMist(
  srcData: Uint8ClampedArray,
  cw: number,
  ch: number,
  rgb: [number, number, number],
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext("2d")!;
  const out = ctx.createImageData(cw, ch);
  const px = out.data;
  for (let i = 0; i < px.length; i += 4) {
    const lum = srcData[i] * 0.299 + srcData[i + 1] * 0.587 + srcData[i + 2] * 0.114;
    const a = clamp((lum - 18) / 210, 0, 1);
    px[i] = rgb[0];
    px[i + 1] = rgb[1];
    px[i + 2] = rgb[2];
    px[i + 3] = Math.round(Math.pow(a, 1.15) * 255);
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

/**
 * Pre-tint the monochrome painterly mist JPG into 3 true-alpha offscreen canvases
 * once on load (zero per-frame CSS/Canvas filter cost, universal browser support).
 */
function buildAlphaMists(img: HTMLImageElement): MistSprites | null {
  const cw = 512;
  const ch = 288;
  const tmp = document.createElement("canvas");
  tmp.width = cw;
  tmp.height = ch;
  const tctx = tmp.getContext("2d", { willReadFrequently: true });
  if (!tctx) return null;
  tctx.drawImage(img, 0, 0, cw, ch);
  const data = tctx.getImageData(0, 0, cw, ch).data;
  return {
    night: makeTintedMist(data, cw, ch, [152, 186, 224]),
    twilight: makeTintedMist(data, cw, ch, [246, 184, 140]),
    day: makeTintedMist(data, cw, ch, [248, 245, 238]),
  };
}

/**
 * Living atmospheric foreground layer inside #now:
 *  - Translucent drifting foreground sea-mist framing the lower flanks of "Pasang"
 *  - Graceful pelagic seabirds with wingbeat & glide physics reacting to wind & pointer
 *  - Curling wind streamlines when the visitor clicks/drags open sky
 *  - Nocturnal bioluminescent sparks & daytime sea-spray droplets when touching the ocean
 *  - Ambient drifting marine mist droplets along the horizon
 */
export function HeroAtmosphereCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    initEnv();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let mistSprites: MistSprites | null = null;
    let disposed = false;

    void loadAndDecodePasangAsset("/assets/hero/sea-fog.jpg").then((img) => {
      if (!disposed && img) mistSprites = buildAlphaMists(img);
    });

    const birdCount = byTier(6, 4, 3);
    const dropletCount = byTier(42, 26, 14);
    const birds: Bird[] = [];
    const droplets: MistDroplet[] = [];
    const sparks: Spark[] = [];
    const wisps: WindWisp[] = [];

    const seedEntities = () => {
      birds.length = 0;
      for (let i = 0; i < birdCount; i++) {
        const depth = 0.55 + (i / Math.max(1, birdCount - 1)) * 0.65;
        birds.push({
          x: W * (0.14 + (i * 0.17) % 0.78),
          y: H * (0.13 + ((i * 0.068) % 0.24)),
          vx: (16 + i * 3.5) * depth,
          vy: 0,
          scale: (0.62 + depth * 0.55) * (W < 640 ? 0.78 : 1),
          phase: i * 1.4,
          flapSpeed: 3.1 + (i % 3) * 0.45,
          glideTimer: (i * 2.1) % 6,
          depth,
        });
      }

      droplets.length = 0;
      for (let i = 0; i < dropletCount; i++) {
        droplets.push({
          x: Math.random() * Math.max(W, 1),
          y: Math.random(),
          r: 0.7 + Math.random() * 1.6,
          speed: 14 + Math.random() * 28,
          alpha: 0.14 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (w === W && h === H) return;
      W = w;
      H = h;
      dpr = Math.min(window.devicePixelRatio || 1, byTier(1.75, 1.25, 1));
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedEntities();
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const drawBird = (b: Bird, wing: number, strokeCol: string, alpha: number) => {
      const s = 12 * b.scale;
      const bank = clamp(b.vy * 0.015, -0.35, 0.35);
      const flip = b.vx < 0 ? -1 : 1;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(flip, 1);
      ctx.rotate(bank);
      ctx.strokeStyle = strokeCol;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(1.1, 1.55 * b.scale);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Graceful dual-arc seagull/albatross silhouette
      const lift = wing * s * 0.48;
      const tipY = -s * 0.18 + lift * 1.35;
      const midY = -s * 0.34 + lift * 0.55;
      ctx.beginPath();
      ctx.moveTo(-s * 1.15, tipY);
      ctx.quadraticCurveTo(-s * 0.52, midY, 0, 0);
      ctx.quadraticCurveTo(s * 0.52, midY - s * 0.05, s * 1.05, tipY - s * 0.04);
      ctx.stroke();
      ctx.restore();
    };

    const off = addTick((time, rawDt) => {
      // Only spend CPU while the hero section is visible.
      if (W <= 0 || H <= 0 || scroll.y > H * 1.12 || oceanState.held) return;
      const dt = Math.min(rawDt, 0.05);
      const snap = getSky();
      const daylight = snap.sky.daylight;
      const twilight = snap.sky.twilight;
      const night = 1 - daylight;
      const wl = clamp(oceanState.heroWater > 0 ? oceanState.heroWater - scroll.y : H * 0.62, H * 0.25, H * 0.9);
      const reveal = oceanState.atmosphereOn;

      ctx.clearRect(0, 0, W, H);

      // 1. Consume interactive wind gusts → spawn poetic curling air-current wisps & nudge birds
      while (oceanState.windBursts.length) {
        const g = oceanState.windBursts.shift()!;
        const count = byTier(4, 3, 2);
        const dir = Math.abs(g.vx) > 2 ? Math.sign(g.vx) : 1;
        for (let i = 0; i < count; i++) {
          if (wisps.length > 26) wisps.shift();
          wisps.push({
            x: g.x + (Math.random() - 0.5) * 46,
            y: g.y + (Math.random() - 0.5) * 34,
            vx: (dir * (95 + Math.random() * 85) + g.vx * 2.2) * (0.7 + g.strength * 0.5),
            vy: g.vy * 0.5 + (Math.random() - 0.5) * 20,
            age: 0,
            life: 0.95 + Math.random() * 0.65,
            len: 52 + Math.random() * 68,
            curve: (Math.random() - 0.5) * 26,
            strength: g.strength,
          });
        }
        // Gently nudge nearby seabirds into the gust
        for (const b of birds) {
          const dist = Math.hypot(b.x - g.x, b.y - g.y);
          if (dist < 280) {
            const pull = (1 - dist / 280) * g.strength;
            b.vx += dir * pull * 42;
            b.vy += (b.y < g.y ? -1 : 1) * pull * 14;
          }
        }
      }

      // 2. Consume interactive ocean touches → spawn nocturnal bioluminescent sparks or daytime spray
      while (oceanState.waterBursts.length) {
        const w = oceanState.waterBursts.shift()!;
        const count = byTier(night > 0.35 ? 10 : 7, 6, 3);
        for (let i = 0; i < count; i++) {
          if (sparks.length > 96) sparks.shift();
          const ang = -Math.PI * (0.1 + Math.random() * 0.8);
          const spd = (24 + Math.random() * 78) * (0.5 + w.strength * 0.7);
          sparks.push({
            x: w.x + (Math.random() - 0.5) * 28,
            y: Math.max(wl - 4, w.y + (Math.random() - 0.5) * 14),
            vx: Math.cos(ang) * spd + w.vx * 1.4,
            vy: Math.sin(ang) * spd * (night > 0.35 ? 0.55 : 0.9),
            age: 0,
            life: night > 0.35 ? 0.85 + Math.random() * 0.9 : 0.55 + Math.random() * 0.45,
            size: night > 0.35 ? 1.4 + Math.random() * 2.4 : 1.0 + Math.random() * 1.7,
            bio: night > 0.35,
          });
        }
      }

      // 3. Foreground translucent painterly sea-mist veils framing the lower flanks of "Pasang"
      //    (depth sandwiching: drifts gently IN FRONT of the lower edges of the hero headline!)
      if (mistSprites && reveal > 0.01) {
        const px = oceanState.parallaxX * 22;
        const py = oceanState.parallaxY * 10;
        const mistH = Math.max(150, H * 0.34);
        const mistY = wl - mistH * 0.56 + py;
        const driftPx = ((oceanState.windDrift * W * 0.35) % W + W) % W;
        const baseAlpha = lerp(0.16, 0.21, daylight) * reveal * (1 + oceanState.windGust * 0.32);

        const drawMistPass = (sprite: HTMLCanvasElement, alpha: number) => {
          if (alpha < 0.008) return;
          ctx.globalAlpha = clamp(alpha, 0, 0.3);
          ctx.drawImage(sprite, driftPx - W + px, mistY, W, mistH);
          ctx.drawImage(sprite, driftPx + px, mistY, W, mistH);
        };

        ctx.save();
        const twWeight = twilight * 0.85;
        const restWeight = 1 - twWeight;
        drawMistPass(mistSprites.night, baseAlpha * restWeight * night);
        drawMistPass(mistSprites.day, baseAlpha * restWeight * daylight);
        drawMistPass(mistSprites.twilight, baseAlpha * twWeight);
        ctx.restore();
      }

      // 4. Drifting horizon sea-spray mist droplets (carried horizontally by wind)
      const windPx = (oceanState.windVelocity * 115 + oceanState.windGust * 140) * (env.reduced ? 0 : 1);
      const dropCol =
        night > 0.45
          ? "rgba(182, 224, 245,"
          : twilight > 0.35
            ? "rgba(255, 220, 186,"
            : "rgba(250, 246, 238,";
      for (const d of droplets) {
        if (!env.reduced) {
          d.x += (d.speed + windPx) * dt;
          if (d.x > W + 12) d.x = -12;
          if (d.x < -12) d.x = W + 12;
        }
        const dy = wl - 48 + d.y * 120 + Math.sin(time * 0.9 + d.phase) * 5;
        const shimmer = 0.55 + 0.45 * Math.sin(time * 1.6 + d.phase);
        const a = d.alpha * shimmer * reveal * (0.65 + oceanState.windGust * 0.5);
        ctx.fillStyle = `${dropCol} ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x + oceanState.parallaxX * 14, dy + oceanState.parallaxY * 6, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Curling wind streamline wisps across the open sky
      for (let i = wisps.length - 1; i >= 0; i--) {
        const w = wisps[i];
        w.age += dt;
        if (w.age >= w.life) {
          wisps.splice(i, 1);
          continue;
        }
        const p = w.age / w.life;
        w.x += w.vx * dt;
        w.y += (w.vy + Math.sin(w.age * 4.5 + i) * 14) * dt;
        w.vx *= Math.exp(-dt * 1.15);

        const fade = Math.sin(p * Math.PI) * (0.34 + w.strength * 0.22);
        const dir = w.vx >= 0 ? 1 : -1;
        const tailX = w.x - dir * w.len * (0.4 + 0.6 * p);
        const tailY = w.y - w.vy * 0.14;
        const ctrlX = (w.x + tailX) * 0.5;
        const ctrlY = (w.y + tailY) * 0.5 + w.curve * Math.sin(p * Math.PI);

        const grad = ctx.createLinearGradient(tailX, tailY, w.x, w.y);
        const base = daylight > 0.5 ? "29, 42, 47" : "220, 236, 255";
        grad.addColorStop(0, `rgba(${base}, 0)`);
        grad.addColorStop(0.55, `rgba(${base}, ${(fade * 0.75).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${base}, 0)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.25;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, w.x, w.y);
        ctx.stroke();
      }

      // 6. Living pelagic seabirds gliding & banking across the upper sky
      const birdStroke =
        night > 0.55
          ? "rgba(216, 232, 248, 0.58)"
          : twilight > 0.35
            ? "rgba(42, 34, 48, 0.72)"
            : "rgba(29, 42, 47, 0.66)";

      for (const b of birds) {
        if (!env.reduced) {
          const targetVx = (18 + oceanState.windVelocity * 62 + oceanState.windGust * 52) * b.depth;
          b.vx += (targetVx - b.vx) * Math.min(1, dt * 1.2);

          // Gentle pointer avoidance if cursor glides close to a bird
          if (pointer.active && pointer.type !== "touch") {
            const dx = b.x - pointer.x;
            const dy = b.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 130 && dist > 1) {
              const repel = (1 - dist / 130) * 65 * dt;
              b.vx += (dx / dist) * repel;
              b.vy += (dy / dist) * repel;
            }
          }

          const restY = H * (0.14 + (b.depth - 0.55) * 0.32) + Math.sin(time * 0.5 + b.phase) * 14;
          b.vy += (restY - b.y) * 0.45 * dt;
          b.vy *= Math.exp(-dt * 1.8);

          b.x += b.vx * dt;
          b.y += b.vy * dt;

          if (b.x > W + 45) b.x = -40;
          if (b.x < -45) b.x = W + 40;
          b.y = clamp(b.y, H * 0.08, Math.max(H * 0.16, wl - 48));
        }

        // Natural cycle: flap for ~2.2s, then glide calmly for ~3.4s
        const cycle = (time + b.glideTimer) % 5.6;
        const wing =
          env.reduced || cycle > 2.2
            ? Math.sin(time * 0.9 + b.phase) * 0.14
            : Math.sin(time * b.flapSpeed + b.phase) * 0.88;

        const bAlpha = (0.45 + 0.45 * b.depth) * reveal;
        drawBird(
          {
            ...b,
            x: b.x + oceanState.parallaxX * 16 * b.depth,
            y: b.y + oceanState.parallaxY * 8 * b.depth,
          },
          wing,
          birdStroke,
          bAlpha,
        );
      }

      // 7. Interactive bioluminescent sparks (night) & sunlit sea-spray droplets (day)
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) {
          sparks.splice(i, 1);
          continue;
        }
        const p = s.age / s.life;
        s.x += (s.vx + oceanState.windVelocity * 24) * dt;
        s.y += s.vy * dt;
        s.vy += (s.bio ? 18 : 135) * dt;
        s.vx *= Math.exp(-dt * 1.8);

        const alpha = (1 - p) * (s.bio ? 0.92 : 0.72);
        if (s.bio) {
          // Luminous cyan-turquoise Noctiluca halo + bright core
          const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.size * 3.6);
          g.addColorStop(0, `rgba(170, 252, 255, ${alpha.toFixed(3)})`);
          g.addColorStop(0.45, `rgba(48, 224, 232, ${(alpha * 0.55).toFixed(3)})`);
          g.addColorStop(1, "rgba(48, 224, 232, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 3.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(252, 248, 240, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * (1 - p * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    return () => {
      disposed = true;
      off();
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[6] h-full w-full"
      aria-hidden="true"
    />
  );
}
