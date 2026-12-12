"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { sunlight } from "@/content/copy";
import {
  FISH,
  MAX_DEPTH,
  ONE_PERCENT,
  bandLeft,
  depthColorMatrix,
  depthToY,
  lightLeft,
  seenAt,
  toCss,
  toHex,
  yToDepth,
  type FishPart,
} from "@/lib/colour-depth";
import { env, initEnv } from "@/lib/env";
import { clamp, damp, lerp } from "@/lib/math";
import { trackRect } from "@/lib/rect";
import { tickWhileVisible } from "@/lib/ticker";
import { Lines } from "../../ui/text";

const copy = sunlight.colour;
const PARTS = Object.keys(FISH) as FishPart[];
const SURFACE = Object.fromEntries(PARTS.map((p) => [p, seenAt(FISH[p], 0)])) as Record<string, number[]> as Record<FishPart, number[]>;
const SURFACE_VARS = Object.fromEntries(PARTS.map((p) => [`--c-${p}`, toCss(SURFACE[p])])) as CSSProperties;
const TICKS = [0, 5, 10, 20, 40, 75, 100, 150, 200];
const at = (m: number) => `${(depthToY(m) * 100).toFixed(3)}%`;

/** Each shaft fades the way its colour does, sampled along the square-root axis. */
const SHAFTS = copy.bands.map((band, i) => {
  const end = Math.min(ONE_PERCENT[i], MAX_DEPTH);
  const stops = Array.from({ length: 9 }, (_, k) => {
    const y = (k / 8) * depthToY(end);
    const a = 0.5 * bandLeft(i, yToDepth(y));
    return `color-mix(in srgb, ${band.hex} ${(a * 100).toFixed(1)}%, transparent) ${((k / 8) * 100).toFixed(1)}%`;
  });
  return {
    ...band,
    end: ONE_PERCENT[i],
    height: at(end),
    background: `linear-gradient(to bottom, ${stops.join(", ")})`,
    dur: `${(8 + i * 1.7).toFixed(1)}s`,
  };
});

const formatLight = (m: number) => {
  const p = lightLeft(m) * 100;
  return `${p >= 10 ? p.toFixed(0) : p >= 1 ? p.toFixed(1) : p.toFixed(2)}%`;
};

/** A reef fish painted in the colours the experiment is about: red, yellow, blue, white. */
function Specimen({ matrixRef }: { matrixRef: RefObject<SVGFEColorMatrixElement | null> }) {
  return (
    <svg viewBox="0 0 200 126" aria-hidden="true">
      <defs>
        <filter id="colour-depth-specimen-filter" colorInterpolationFilters="sRGB" x="-10%" y="-10%" width="120%" height="120%">
          <feColorMatrix ref={matrixRef} type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0" />
        </filter>
      </defs>
      <image
        href="/assets/creatures/reef-fish.png"
        x="0"
        y="0"
        width="200"
        height="126"
        preserveAspectRatio="xMidYMid meet"
        filter="url(#colour-depth-specimen-filter)"
      />
    </svg>
  );
}

/**
 * Fig. 1 — a red fish lowered through clear water. By default it sinks with
 * the scroll (it sits at mid-screen while the plate passes); dragging takes
 * over until the plate leaves the screen. Its colours are worked out per
 * depth from how fast water absorbs each band of light. Tap = sub's lamp.
 * Writes happen only when the depth or the lamp actually change. The plate's
 * insides mount when it nears the screen: its box is sized up front, so
 * nothing shifts, and the first hydration has a hundred fewer nodes to walk.
 */
export function ColourDepth() {
  const root = useRef<HTMLDivElement>(null);
  const scale = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const fish = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const matrix = useRef<SVGFEColorMatrixElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const s = scale.current;
    if (!s) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "120% 0px" },
    );
    io.observe(s);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    initEnv();
    const el = root.current;
    const s = scale.current;
    const r = row.current;
    const f = fish.current;
    const g = glow.current;
    if (!el || !s || !r || !f || !g) return;

    const box = trackRect(s);
    const all = (k: string) => Array.from(el.querySelectorAll<HTMLElement>(`[data-cd="${k}"]`));
    const depthEls = all("depth");
    const lightEls = all("light");
    const hexEls = all("hex");
    const chipEls = all("chip");
    const lampEls = all("lamp");
    const words = Array.from(el.querySelectorAll<HTMLElement>("[data-band]"));

    const state = { depth: 0, target: 0, manual: env.reduced, lamp: 0 };
    let drawnDepth = -1;
    let drawnLamp = -1;
    let drawnH = -1;
    let lastM = -1;
    let lastHex = "";
    let lampShown = false;

    const render = () => {
      const m = state.depth;
      const lamp = state.lamp;
      drawnDepth = m;
      drawnLamp = lamp;
      drawnH = box.box.height;
      r.style.transform = `translate3d(0, ${(depthToY(m) * drawnH).toFixed(1)}px, 0)`;
      let hex = "";
      for (const part of PARTS) {
        const seen = seenAt(FISH[part], m);
        const sur = SURFACE[part];
        const c = lamp > 0 ? [lerp(seen[0], sur[0], lamp), lerp(seen[1], sur[1], lamp), lerp(seen[2], sur[2], lamp)] : seen;
        f.style.setProperty(`--c-${part}`, toCss(c));
        if (part === "body") hex = toHex(c);
      }
      matrix.current?.setAttribute("values", depthColorMatrix(m, lamp));
      for (let i = 0; i < words.length; i++) words[i].style.opacity = bandLeft(i, m).toFixed(3);
      g.style.opacity = lamp.toFixed(3);

      const rounded = Math.round(m);
      if (rounded !== lastM) {
        lastM = rounded;
        depthEls.forEach((d) => (d.textContent = `${rounded} m`));
        lightEls.forEach((d) => (d.textContent = formatLight(m)));
        f.setAttribute("aria-valuenow", String(rounded));
        f.setAttribute("aria-valuetext", `${rounded} metres`);
      }
      if (hex !== lastHex) {
        lastHex = hex;
        hexEls.forEach((d) => (d.textContent = hex));
        chipEls.forEach((d) => (d.style.background = hex));
      }
      const on = lamp > 0.5;
      if (on !== lampShown) {
        lampShown = on;
        lampEls.forEach((d) => d.toggleAttribute("data-on", on));
      }
    };
    render();

    const stop = tickWhileVisible(
      s,
      (_, dt) => {
        if (!state.manual) state.target = yToDepth((window.innerHeight * 0.5 - box.top()) / box.box.height);
        state.depth = env.reduced ? state.target : damp(state.depth, state.target, state.manual ? 16 : 9, dt);
        if (Math.abs(state.depth - drawnDepth) > 0.02 || state.lamp !== drawnLamp || box.box.height !== drawnH) render();
      },
      "10% 0px",
    );

    // Leaving the plate hands the fish back to the scroll.
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) state.manual = env.reduced;
    });
    io.observe(s);

    let lampTl: gsap.core.Timeline | null = null;
    const lampOn = () => {
      lampTl?.kill();
      lampTl = gsap
        .timeline({ onUpdate: render })
        .to(state, { lamp: 1, duration: env.reduced ? 0 : 0.35, ease: "power2.out" })
        .to(state, { lamp: 0, duration: env.reduced ? 0 : 1.6, ease: "power2.inOut" }, "+=2.4");
    };

    let dragId = -1;
    let downY = 0;
    let grab = 0;
    let moved = false;
    const onDown = (e: PointerEvent) => {
      if (e.button > 0) return;
      dragId = e.pointerId;
      f.setPointerCapture(e.pointerId);
      downY = e.clientY;
      grab = e.clientY - (box.top() + depthToY(state.depth) * box.box.height);
      moved = false;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== dragId) return;
      if (!moved && Math.abs(e.clientY - downY) < 5) return;
      moved = true;
      state.manual = true;
      state.target = yToDepth((e.clientY - grab - box.top()) / box.box.height);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== dragId) return;
      dragId = -1;
      if (!moved) lampOn();
    };
    const onKey = (e: KeyboardEvent) => {
      const step = e.shiftKey ? 20 : 5;
      let t = state.manual ? state.target : state.depth;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") t += step;
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") t -= step;
      else if (e.key === "Home") t = 0;
      else if (e.key === "End") t = MAX_DEPTH;
      else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        lampOn();
        return;
      } else return;
      e.preventDefault();
      state.manual = true;
      state.target = clamp(t, 0, MAX_DEPTH);
    };
    f.addEventListener("pointerdown", onDown);
    f.addEventListener("pointermove", onMove);
    f.addEventListener("pointerup", onUp);
    f.addEventListener("pointercancel", onUp);
    f.addEventListener("keydown", onKey);

    return () => {
      stop();
      io.disconnect();
      box.dispose();
      lampTl?.kill();
      f.removeEventListener("pointerdown", onDown);
      f.removeEventListener("pointermove", onMove);
      f.removeEventListener("pointerup", onUp);
      f.removeEventListener("pointercancel", onUp);
      f.removeEventListener("keydown", onKey);
    };
  }, [near]);

  const surfaceHex = toHex(SURFACE.body);

  return (
    <div ref={root} className="wrap grid-12 relative gap-y-12">
      <div className="col-span-12 lg:col-span-5 lg:col-start-2">
        <div className="flex flex-col gap-6 lg:sticky lg:top-[13vh]">
          <p className="mono opacity-70">{copy.kicker}</p>
          <Lines lines={copy.title} className="display text-[clamp(2.3rem,1.3rem+3.3vw,4.6rem)]" />
          <p className="display display-italic flex flex-wrap gap-x-[0.4em] text-[clamp(1.5rem,1rem+1.55vw,2.5rem)] leading-none" aria-hidden="true">
            {copy.bands.map((b, i) => (
              <span key={b.name} className="colour-word">
                <span className="colour-word-ghost">{b.name}</span>
                <span className="colour-word-ink" data-band={i} style={{ color: b.hex }}>
                  {b.name}
                </span>
              </span>
            ))}
          </p>
          <p className="max-w-[32rem] leading-relaxed opacity-80" data-fade="">
            {copy.body}
          </p>
          <dl className="mono grid max-w-[32rem] grid-cols-[auto_1fr] gap-x-8 gap-y-2 border-t border-current/20 pt-4" data-fade="">
            <dt className="opacity-60">{copy.depth}</dt>
            <dd data-cd="depth">0 m</dd>
            <dt className="opacity-60">{copy.light}</dt>
            <dd data-cd="light">100%</dd>
            <dt className="opacity-60">{copy.looks}</dt>
            <dd className="flex items-center gap-2">
              <span data-cd="chip" className="inline-block size-3 rounded-full" style={{ background: surfaceHex }} />
              <span data-cd="hex">{surfaceHex}</span>
              <span data-cd="lamp" className="colour-lamp-tag">· {copy.lampOn}</span>
            </dd>
          </dl>
          <p className="max-w-[30rem] text-[0.9rem] leading-relaxed opacity-65" data-fade="">
            {copy.lamp}
          </p>
        </div>
      </div>

      <figure className="col-span-12 lg:col-span-5 lg:col-start-7">
        <div className="colour-plate relative h-[clamp(38rem,118vh,62rem)] overflow-hidden rounded-[1.75rem]">
          <div className="absolute inset-x-5 top-4 flex items-center justify-between">
            <span className="mono opacity-70">{copy.surface}</span>
            <span className="mono opacity-70">{copy.hint} ↓</span>
          </div>
          <div ref={scale} className="absolute inset-x-0 bottom-12 top-16">
            {near && <PlateContents rowRef={row} fishRef={fish} glowRef={glow} matrixRef={matrix} surfaceHex={surfaceHex} />}
          </div>
        </div>
        <figcaption className="mono mt-4 max-w-[34rem] opacity-60">{copy.scale}</figcaption>
      </figure>
    </div>
  );
}

/** Ticks, light shafts and the specimen on its depth line. */
function PlateContents({
  rowRef,
  fishRef,
  glowRef,
  matrixRef,
  surfaceHex,
}: {
  rowRef: RefObject<HTMLDivElement | null>;
  fishRef: RefObject<HTMLDivElement | null>;
  glowRef: RefObject<HTMLDivElement | null>;
  matrixRef: RefObject<SVGFEColorMatrixElement | null>;
  surfaceHex: string;
}) {
  return (
    <>
      {/* depth grid */}
      {TICKS.map((m) => (
        <div key={m} className="absolute inset-x-0 flex items-center gap-3 pl-5" style={{ top: at(m) }}>
          <span className="mono w-12 -translate-y-1/2 text-[0.62rem] opacity-60">{m} m</span>
          <span className="h-px flex-1 -translate-y-1/2 bg-[var(--color-shell)] opacity-[0.08]" />
        </div>
      ))}
      <span className="mono absolute right-5 -translate-y-[130%] text-[0.62rem] opacity-55" style={{ top: at(75) }}>
        {copy.light10}
      </span>
      <span className="mono absolute right-5 -translate-y-[130%] text-[0.62rem] opacity-55" style={{ top: at(150) }}>
        {copy.light1}
      </span>

      {/* light shafts, one per colour */}
      <div className="absolute inset-y-0 left-[4.75rem] right-6" aria-hidden="true">
        {SHAFTS.map((sh, i) => (
          <div
            key={sh.name}
            className="colour-shaft"
            style={{ left: `${(i * 20 + 3).toFixed(1)}%`, width: "14%", height: sh.height, background: sh.background, ["--d" as string]: sh.dur }}
          />
        ))}
        {SHAFTS.map((sh, i) => (
          <span
            key={sh.name}
            className="mono absolute -translate-x-1/2 whitespace-nowrap text-center text-[0.6rem] leading-tight opacity-80"
            style={{ left: `${(i * 20 + 10).toFixed(1)}%`, top: sh.end > MAX_DEPTH ? "auto" : at(sh.end), bottom: sh.end > MAX_DEPTH ? "0.5rem" : "auto" }}
          >
            <span style={{ color: sh.hex }}>●</span> {sh.name}
            <br />
            <span className="opacity-60">{sh.end > MAX_DEPTH ? `${Math.round(sh.end)} m ↓` : `${Math.round(sh.end)} m`}</span>
          </span>
        ))}
      </div>

      {/* the specimen, riding its depth line */}
      <div ref={rowRef} className="absolute inset-x-0 top-0 h-0 will-change-transform">
        <div className="absolute left-[4.75rem] right-0 top-0 h-px bg-[var(--color-shell)] opacity-30" />
        <div className="absolute right-4 top-0 flex -translate-y-[140%] items-center gap-2 text-[var(--color-shell)]">
          <span data-cd="chip" className="inline-block size-2.5 rounded-full" style={{ background: surfaceHex }} />
          <span className="mono text-[0.62rem]" data-cd="depth">
            0 m
          </span>
        </div>
        <div
          ref={fishRef}
          className="colour-fish absolute left-[56%] top-0 w-[clamp(6.5rem,10vw,9rem)] -translate-x-1/2 -translate-y-1/2"
          style={SURFACE_VARS}
          role="slider"
          tabIndex={0}
          aria-label={copy.slider}
          aria-valuemin={0}
          aria-valuemax={MAX_DEPTH}
          aria-valuenow={0}
          aria-valuetext="0 metres"
          data-cursor="Drag"
        >
          <div ref={glowRef} className="colour-glow pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[280%] -translate-x-1/2 -translate-y-1/2 rounded-full" />
          <div className="colour-fish-bob relative">
            <Specimen matrixRef={matrixRef} />
          </div>
        </div>
      </div>
    </>
  );
}
