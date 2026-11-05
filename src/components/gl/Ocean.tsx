"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Mesh, Program, Renderer, Texture, Triangle, type OGLRenderingContext } from "ogl";
import { useEffect, useRef } from "react";
import { C } from "@/components/stickers/shapes";
import { depth } from "@/lib/depth";
import { byTier, env, initEnv } from "@/lib/env";
import { clamp, hexToRgb, lerp, smoothstep, type RGB } from "@/lib/math";
import { oceanState } from "@/lib/ocean-state";
import { pointer } from "@/lib/pointer";
import { scroll } from "@/lib/scroll";
import { getSky } from "@/lib/sky-store";
import { addTick } from "@/lib/ticker";
import { fragment, vertex } from "./shaders";

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Metres → 0…1 darkness: quick through the sunlit zone, full black by 1,000 m. */
const depth01 = (m: number) => clamp(Math.pow(m / 1000, 0.55));
const INK_DAY = hexToRgb(C.ink);
const INK_NIGHT: RGB = [0.93, 0.9, 0.84];

/**
 * Compile and link the shader without blocking: with KHR_parallel_shader_compile
 * we poll for completion instead of asking for LINK_STATUS (which waits). The
 * driver's program cache then makes ogl's own identical link near-instant.
 */
function warmProgram(gl: OGLRenderingContext, vs: string, fs: string) {
  const ext = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
  if (!ext) return Promise.resolve();
  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const v = make(gl.VERTEX_SHADER, vs);
  const f = make(gl.FRAGMENT_SHADER, fs);
  const p = gl.createProgram()!;
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  return new Promise<void>((resolve) => {
    const check = () => {
      if (!gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)) return void setTimeout(check, 40);
      gl.deleteProgram(p);
      gl.deleteShader(v);
      gl.deleteShader(f);
      resolve();
    };
    check();
  });
}

/**
 * The fixed ocean behind the page. One WebGL context, one draw call per frame,
 * and no draw at all while an opaque zone covers it.
 */
export default function Ocean() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initEnv();
    const container = host.current;
    if (!container) return;

    let renderer: Renderer;
    try {
      renderer = new Renderer({
        dpr: 1,
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }
    const gl = renderer.gl;
    if (!gl) return;
    const canvas = gl.canvas as HTMLCanvasElement;
    canvas.style.display = "block";
    container.appendChild(canvas);

    // The sea is soft, noise-based imagery and the crisp type lives in the DOM,
    // so the canvas can render well below device resolution.
    const dprMax = byTier(1.25, 1, 1);
    let scale = byTier(1, 0.85, 0.6);
    const minScale = byTier(0.6, 0.5, 0.45);

    // Headline texture for the refracted letters under the water.
    const textCanvas = document.createElement("canvas");
    // A CPU-backed canvas: it is only ever uploaded to the GL texture, and a
    // GPU-backed one would have to be read back for that (a stall every redraw).
    const tctx = textCanvas.getContext("2d", { willReadFrequently: true })!;
    const textTex = new Texture(gl, {
      image: textCanvas,
      generateMipmaps: false,
      flipY: false,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
      wrapS: gl.CLAMP_TO_EDGE,
      wrapT: gl.CLAMP_TO_EDGE,
    });

    // Ripple centres are kept in document px so a ripple stays where the water
    // was touched; each frame they're shifted into the viewport on the CPU
    // (small numbers for the GPU, whatever float precision it has).
    const ripples = Array.from({ length: 8 }, () => [0, 0, -100, 0]);
    const rippleView = Array.from({ length: 8 }, () => [0, 0, -100, 0]);
    let rippleIndex = 0;

    const uniforms = {
      uViewport: { value: [1, 1] },
      uTime: { value: 0 },
      uWater: { value: 0 },
      uDive: { value: 0 },
      uDepth: { value: 0 },
      uCaustics: { value: 0 },
      uShafts: { value: 0 },
      uDaylight: { value: 1 },
      uSkyTop: { value: [0.6, 0.75, 0.82] },
      uSkyHor: { value: [0.95, 0.92, 0.87] },
      uWaterFar: { value: [0.25, 0.55, 0.59] },
      uWaterNear: { value: [0.09, 0.27, 0.32] },
      uDeep: { value: hexToRgb(C.deep) },
      uAbyss: { value: hexToRgb("#0B1C24") },
      uInk: { value: INK_DAY },
      uSun: { value: [0, 0, 0] },
      uMoon: { value: [0, 0, 0, 0] },
      uText: { value: textTex },
      uTextOn: { value: 0 },
      uScroll: { value: 0 },
      uRipples: { value: rippleView },
    };

    let mesh: Mesh | null = null;
    let disposed = false;
    void warmProgram(gl, vertex, fragment).then(() => {
      if (disposed) return;
      const program = new Program(gl, { vertex, fragment, uniforms, depthTest: false, depthWrite: false });
      mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
    });

    let W = 0;
    let H = 0;

    const drawText = () => {
      const tScale = byTier(1, 0.8, 0.6);
      textCanvas.width = Math.max(1, Math.round(W * tScale));
      textCanvas.height = Math.max(1, Math.round(H * tScale));
      tctx.setTransform(tScale, 0, 0, tScale, 0, 0);
      tctx.clearRect(0, 0, W, H);
      const h1 = document.querySelector<HTMLElement>("[data-hero-title]");
      const chars = h1?.querySelectorAll<HTMLElement>("[data-ch]");
      if (h1 && chars?.length) {
        const cs = getComputedStyle(chars[0]);
        const size = parseFloat(cs.fontSize);
        tctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const m = tctx.measureText("Hg");
        const asc = m.fontBoundingBoxAscent || size * 0.92;
        const desc = m.fontBoundingBoxDescent || size * 0.25;
        const lh = parseFloat(cs.lineHeight) || size;
        const box = h1.getBoundingClientRect();
        const top = box.top + window.scrollY;
        tctx.fillStyle = "#000";
        chars.forEach((c) => {
          const y = top + c.offsetTop + (lh - (asc + desc)) / 2 + asc;
          tctx.fillText(c.textContent ?? "", box.left + c.offsetLeft, y);
        });
      }
      textTex.image = textCanvas;
      textTex.needsUpdate = true;
      oceanState.textDirty = false;
    };

    const resize = (force = false) => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!force && w === W && h === H) return;
      W = w;
      H = h;
      renderer.dpr = Math.min(window.devicePixelRatio || 1, dprMax) * scale;
      renderer.setSize(W, H);
      uniforms.uViewport.value = [W, H];
      oceanState.textDirty = true;
    };
    resize(true);
    const ro = new ResizeObserver(() => resize());
    ro.observe(container);

    // Where the see-through zones are, in document px.
    const bounds = { heroEnd: 0, diveStart: 0, oceanEnd: 0 };
    const measure = () => {
      const sy = window.scrollY;
      const now = document.getElementById("now");
      const dive = document.getElementById("dive");
      const end = document.getElementById("twilight");
      const diveBox = dive?.parentElement?.classList.contains("pin-spacer") ? dive.parentElement : dive;
      bounds.heroEnd = now ? now.getBoundingClientRect().bottom + sy : 0;
      bounds.diveStart = diveBox ? diveBox.getBoundingClientRect().top + sy : Infinity;
      bounds.oceanEnd = end ? end.getBoundingClientRect().bottom + sy : bounds.diveStart;
      oceanState.textDirty = true;
    };
    measure();
    ScrollTrigger.addEventListener("refresh", measure);
    document.fonts?.ready.then(() => (oceanState.textDirty = true));

    let visible = true;
    let textOn = 0;
    let lastMoveRipple = 0;
    let frames = 0;
    let frameTime = 0;
    let warm = 0;
    let first = true;

    const onDown = (e: PointerEvent) => {
      if (visible) oceanState.pending.push({ x: e.clientX, y: e.clientY + scroll.y, s: 1 });
    };
    window.addEventListener("pointerdown", onDown, { passive: true });

    let lost = false;
    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      document.documentElement.removeAttribute("data-gl");
      canvas.style.visibility = "hidden";
    };
    canvas.addEventListener("webglcontextlost", onLost);

    const off = addTick((time, dt) => {
      if (lost || !mesh) return;
      const y = scroll.y;
      const inHero = y < bounds.heroEnd;
      const show = inHero || (y + H > bounds.diveStart && y < bounds.oceanEnd);
      if (show !== visible) {
        visible = show;
        canvas.style.visibility = show ? "visible" : "hidden";
      }
      if (!show) return;
      // Warm up with one frame (shader compile, ready signal), then rest while covered.
      if (oceanState.held && !first) return;
      if (oceanState.textDirty) drawText();

      const t = env.reduced ? 14 : time;
      const snap = getSky();
      const sky = snap.sky;
      let water: number;
      let dive: number;
      let metres = 0;
      if (inHero) {
        water = oceanState.heroWater - y;
        dive = 0;
      } else {
        const p = oceanState.dive;
        water = lerp(H * 0.8, -H * 0.3, easeInOut(p));
        dive = smoothstep(0.08, 0.6, p);
        metres = depth.metres;
      }

      textOn += ((inHero ? oceanState.textOn : 0) - textOn) * Math.min(1, dt * 2.5);

      while (oceanState.pending.length) {
        const r = oceanState.pending.shift()!;
        ripples[rippleIndex] = [r.x, r.y, t, r.s];
        rippleIndex = (rippleIndex + 1) % ripples.length;
      }
      const speed = Math.hypot(pointer.vx, pointer.vy);
      if (!env.reduced && speed > 26 && t - lastMoveRipple > 0.22 && pointer.y > water) {
        lastMoveRipple = t;
        ripples[rippleIndex] = [pointer.x, pointer.y + y, t, 0.35];
        rippleIndex = (rippleIndex + 1) % ripples.length;
      }

      for (let i = 0; i < ripples.length; i++) {
        const r = ripples[i];
        const v = rippleView[i];
        v[0] = r[0];
        v[1] = r[1] - y;
        v[2] = r[2];
        v[3] = r[3];
      }

      const horizon = Math.max(water, 0);
      const skyH = Math.max(horizon - H * 0.08, 0);
      const sunVis = smoothstep(-0.06, 0.06, sky.sun.y);
      const moonVis = smoothstep(-0.06, 0.06, sky.moon.y) * (1 - sky.daylight * 0.55);

      const u = uniforms;
      u.uTime.value = t;
      u.uWater.value = water;
      u.uDive.value = dive;
      u.uDepth.value = depth01(metres);
      u.uCaustics.value = dive * (1 - smoothstep(10, 130, metres));
      u.uShafts.value = dive * (1 - smoothstep(30, 340, metres));
      u.uDaylight.value = sky.daylight;
      u.uSkyTop.value = sky.top;
      u.uSkyHor.value = sky.horizon;
      u.uWaterFar.value = sky.water;
      u.uWaterNear.value = sky.waterNear;
      u.uInk.value = sky.daylight > 0.5 ? INK_DAY : INK_NIGHT;
      u.uSun.value = [sky.sun.x * W, horizon - sky.sun.y * skyH, sunVis];
      u.uMoon.value = [sky.moon.x * W, horizon - sky.moon.y * skyH, moonVis, snap.moon.phase];
      u.uTextOn.value = textOn;
      u.uScroll.value = y;

      renderer.render({ scene: mesh });

      if (first) {
        first = false;
        oceanState.ready = true;
        document.documentElement.setAttribute("data-gl", "");
        window.dispatchEvent(new Event("ocean:ready"));
      }

      // Adaptive quality: if we can't hold ~46 fps, render fewer pixels.
      warm += dt;
      if (warm > 2 && scale > minScale) {
        frames++;
        frameTime += dt;
        if (frames >= 90) {
          if (frameTime / frames > 1 / 46) {
            scale = Math.max(minScale, scale - 0.15);
            resize(true);
          }
          frames = 0;
          frameTime = 0;
        }
      }
    });

    return () => {
      disposed = true;
      off();
      ro.disconnect();
      ScrollTrigger.removeEventListener("refresh", measure);
      window.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, []);

  return <div ref={host} className="ocean pointer-events-none fixed inset-x-0 top-0 h-lvh" aria-hidden="true" />;
}
