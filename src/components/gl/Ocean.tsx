"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Mesh, Program, Renderer, Texture, Triangle, type OGLRenderingContext } from "ogl";
import { useEffect, useRef } from "react";
import { C } from "@/components/stickers/shapes";
import { triggerWaterAudio, triggerWindAudio } from "@/lib/audio";
import { depth } from "@/lib/depth";
import { byTier, env, initEnv } from "@/lib/env";
import { clamp, damp, hexToRgb, lerp, smoothstep, type RGB } from "@/lib/math";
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
const INK_NIGHT: RGB = [0.95, 0.92, 0.87];
const INTERACTIVE_SELECTOR =
  "a, button, input, select, textarea, label, summary, [role='slider'], [role='button'], [data-sticker], [data-astrolabe-handle]";
const RIPPLE_COUNT = 12;

/**
 * Compile and link the shader without blocking: with KHR_parallel_shader_compile
 * we poll for completion instead of asking for LINK_STATUS (which waits).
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

function makeBlackTexture(gl: OGLRenderingContext) {
  return new Texture(gl, {
    image: new Uint8Array([0, 0, 0, 255]),
    width: 1,
    height: 1,
    generateMipmaps: false,
    flipY: false,
    minFilter: gl.LINEAR,
    magFilter: gl.LINEAR,
    wrapS: gl.CLAMP_TO_EDGE,
    wrapT: gl.CLAMP_TO_EDGE,
  });
}

function loadTextureImage(
  gl: OGLRenderingContext,
  tex: Texture,
  src: string,
  onLoaded: () => void,
) {
  const img = new Image();
  img.decoding = "async";
  img.crossOrigin = "anonymous";
  img.onload = () => {
    tex.image = img;
    tex.width = img.naturalWidth || img.width;
    tex.height = img.naturalHeight || img.height;
    tex.minFilter = gl.LINEAR;
    tex.magFilter = gl.LINEAR;
    tex.needsUpdate = true;
    onLoaded();
  };
  img.src = src;
  return img;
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

    // Keep crisp cloud & specular quality on desktop while scaling gracefully on lower tiers.
    const dprMax = byTier(1.35, 1, 1);
    let scale = byTier(1, 0.85, 0.62);
    const minScale = byTier(0.62, 0.52, 0.45);

    // Headline texture for the refracted letters under the water.
    const textCanvas = document.createElement("canvas");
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

    // Painterly volumetric cumulus & high-altitude mist luminance textures.
    const cloudTex = makeBlackTexture(gl);
    const mistTex = makeBlackTexture(gl);
    let loadedTexCount = 0;
    let cloudReadyTarget = 0;
    let cloudReady = 0;
    let disposed = false;

    const markTexLoaded = () => {
      if (disposed) return;
      loadedTexCount++;
      if (loadedTexCount >= 2) cloudReadyTarget = 1;
    };
    loadTextureImage(gl, cloudTex, "/assets/hero/clouds-volumetric.jpg", markTexLoaded);
    loadTextureImage(gl, mistTex, "/assets/hero/clouds-mist.jpg", markTexLoaded);

    // Ripple centres in document px so ripples stay pinned where water was touched.
    const ripples = Array.from({ length: RIPPLE_COUNT }, () => [0, 0, -100, 0]);
    const rippleView = Array.from({ length: RIPPLE_COUNT }, () => [0, 0, -100, 0]);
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
      uTwilight: { value: 0 },
      uAtmosphere: { value: 0 },
      uParallax: { value: [0, 0] },
      uWindDrift: { value: 0 },
      uWindGust: { value: 0 },
      uSkyTop: { value: [0.3, 0.52, 0.67] },
      uSkyHor: { value: [0.91, 0.87, 0.81] },
      uWaterFar: { value: [0.13, 0.43, 0.49] },
      uWaterNear: { value: [0.04, 0.18, 0.24] },
      uDeep: { value: hexToRgb(C.deep) },
      uAbyss: { value: hexToRgb("#0B1C24") },
      uInk: { value: INK_DAY },
      uSun: { value: [0, 0, 0] },
      uMoon: { value: [0, 0, 0, 0] },
      uText: { value: textTex },
      uTextOn: { value: 0 },
      uCloudTex: { value: cloudTex },
      uMistTex: { value: mistTex },
      uCloudReady: { value: 0 },
      uScroll: { value: 0 },
      uRipples: { value: rippleView },
    };

    let mesh: Mesh | null = null;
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
    let atmosphereOn = 0;
    let lastMoveRipple = 0;
    let lastSkyDrag = 0;
    let frames = 0;
    let frameTime = 0;
    let warm = 0;
    let first = true;
    let skyDragging = false;

    const pushWindGust = (x: number, y: number, vx: number, vy: number, strength: number) => {
      const dir = Math.abs(vx) > 2 ? Math.sign(vx) : 1;
      oceanState.windGust = clamp(oceanState.windGust + strength * 0.55, 0, 1);
      oceanState.windVelocity = clamp(oceanState.windVelocity + dir * strength * 0.55, -0.95, 0.95);
      oceanState.windBursts.push({ x, y, vx: Math.abs(vx) > 2 ? vx : dir * 18, vy, strength });
      triggerWindAudio(strength);
    };

    const onDown = (e: PointerEvent) => {
      if (!visible || e.button > 0) return;
      const target = e.target as Element | null;
      const inHero = scroll.y < bounds.heroEnd;
      const waterY = inHero ? oceanState.heroWater - scroll.y : -1;

      if (inHero && target?.closest(INTERACTIVE_SELECTOR)) return;

      if (inHero && e.clientY <= waterY) {
        // Click or drag in open sky stirs a maritime wind gust.
        skyDragging = true;
        pushWindGust(e.clientX, e.clientY, pointer.vx || 18, pointer.vy * 0.3, 0.72);
      } else {
        // Click on the sea creates a crisp ripple + bioluminescent/spray burst.
        oceanState.pending.push({ x: e.clientX, y: e.clientY + scroll.y, s: 1.08 });
        if (inHero) {
          oceanState.waterBursts.push({ x: e.clientX, y: e.clientY, vx: pointer.vx, vy: pointer.vy, strength: 1 });
          triggerWaterAudio(0.78);
        }
      }
    };

    const onUp = () => {
      skyDragging = false;
    };

    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });

    let lost = false;
    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      document.documentElement.removeAttribute("data-gl");
      canvas.style.visibility = "hidden";
    };
    canvas.addEventListener("webglcontextlost", onLost);

    const off = addTick((time, rawDt) => {
      if (lost || !mesh) return;
      const dt = Math.min(rawDt, 0.05);
      const y = scroll.y;
      const inHero = y < bounds.heroEnd;
      const show = inHero || (y + H > bounds.diveStart && y < bounds.oceanEnd);
      if (show !== visible) {
        visible = show;
        canvas.style.visibility = show ? "visible" : "hidden";
      }
      if (!show) return;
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

      // Smooth cursor parallax shared across WebGL & DOM hero layers
      if (inHero && !env.reduced && pointer.active && pointer.type !== "touch" && W > 0 && H > 0) {
        const tx = clamp((pointer.x / W) * 2 - 1, -1, 1);
        const ty = clamp((pointer.y / H) * 2 - 1, -1, 1);
        oceanState.parallaxX = damp(oceanState.parallaxX, tx, 3.2, dt);
        oceanState.parallaxY = damp(oceanState.parallaxY, ty, 3.2, dt);
      } else {
        oceanState.parallaxX = damp(oceanState.parallaxX, 0, 2.5, dt);
        oceanState.parallaxY = damp(oceanState.parallaxY, 0, 2.5, dt);
      }

      // Wind drift & gust physics (gentle default trade breeze + decaying interactive gusts)
      if (!env.reduced) {
        oceanState.windGust = damp(oceanState.windGust, 0, 0.62, dt);
        oceanState.windVelocity = damp(oceanState.windVelocity, 0.14, 0.45, dt);
        oceanState.windDrift += oceanState.windVelocity * dt * 0.14;
      }

      textOn += ((inHero ? oceanState.textOn : 0) - textOn) * Math.min(1, dt * 2.6);
      atmosphereOn += ((inHero ? oceanState.atmosphereOn : 1) - atmosphereOn) * Math.min(1, dt * 1.9);
      cloudReady += (cloudReadyTarget - cloudReady) * Math.min(1, dt * 2.4);

      while (oceanState.pending.length) {
        const r = oceanState.pending.shift()!;
        ripples[rippleIndex] = [r.x, r.y, t, r.s];
        rippleIndex = (rippleIndex + 1) % ripples.length;
      }

      const speed = Math.hypot(pointer.vx, pointer.vy);
      if (!env.reduced && inHero) {
        // Dragging or brisk swiping across the ocean leaves bioluminescent/foam wake ripples
        if (speed > 14 && t - lastMoveRipple > 0.11 && pointer.y > water) {
          lastMoveRipple = t;
          const strength = clamp(speed / 48, 0.28, 0.85);
          ripples[rippleIndex] = [pointer.x, pointer.y + y, t, strength];
          rippleIndex = (rippleIndex + 1) % ripples.length;
          oceanState.waterBursts.push({
            x: pointer.x,
            y: pointer.y,
            vx: pointer.vx,
            vy: pointer.vy,
            strength: strength * 0.7,
          });
          if (speed > 26) triggerWaterAudio(strength * 0.55);
        }
        // Dragging through open sky continuously stirs streamlines & wind gusts
        if (skyDragging && pointer.down && speed > 8 && t - lastSkyDrag > 0.12 && pointer.y <= water) {
          lastSkyDrag = t;
          pushWindGust(pointer.x, pointer.y, pointer.vx, pointer.vy, clamp(speed / 42, 0.25, 0.72));
        }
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
      const skyH = Math.max(horizon - H * 0.09, 0);
      const sunVis = smoothstep(-0.07, 0.07, sky.sun.y);
      const moonVis = smoothstep(-0.07, 0.07, sky.moon.y) * (1 - sky.daylight * 0.52);

      const u = uniforms;
      u.uTime.value = t;
      u.uWater.value = water;
      u.uDive.value = dive;
      u.uDepth.value = depth01(metres);
      u.uCaustics.value = dive * (1 - smoothstep(10, 130, metres));
      u.uShafts.value = dive * (1 - smoothstep(30, 340, metres));
      u.uDaylight.value = sky.daylight;
      u.uTwilight.value = sky.twilight;
      u.uAtmosphere.value = atmosphereOn;
      u.uParallax.value = [oceanState.parallaxX, oceanState.parallaxY];
      u.uWindDrift.value = oceanState.windDrift;
      u.uWindGust.value = oceanState.windGust;
      u.uSkyTop.value = sky.top;
      u.uSkyHor.value = sky.horizon;
      u.uWaterFar.value = sky.water;
      u.uWaterNear.value = sky.waterNear;
      u.uInk.value = sky.daylight > 0.5 ? INK_DAY : INK_NIGHT;
      u.uSun.value = [sky.sun.x * W, horizon - sky.sun.y * skyH, sunVis];
      u.uMoon.value = [sky.moon.x * W, horizon - sky.moon.y * skyH, moonVis, snap.moon.phase];
      u.uTextOn.value = textOn;
      u.uCloudReady.value = cloudReady;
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
            scale = Math.max(minScale, scale - 0.14);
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
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, []);

  return <div ref={host} className="ocean pointer-events-none fixed inset-x-0 top-0 h-lvh" aria-hidden="true" />;
}
