"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import {
  getPasangPreloadSnapshot,
  onPasangPreloadProgress,
  startPasangPreload,
} from "@/lib/asset-preloader";
import { env, initEnv } from "@/lib/env";
import { fireIntro, onHeroReady } from "@/lib/intro";
import { oceanState } from "@/lib/ocean-state";
import { lenisRef } from "@/lib/scroll";

/**
 * Full-asset rising-tide splashscreen for Nº 01 · Pasang:
 * - Always runs on initial visit AND every browser refresh (skipped only for `?motion=reduce`
 *   or `prefers-reduced-motion: reduce`).
 * - Preloads & decodes all 12 real site assets (hero sea-fog, collectibles, reef fish & midnight
 *   creatures) and waits until fonts, hero geometry, and the WebGL ocean warm-up frame settle.
 * - Uses a dedicated rAF velocity-clamped governor (`dt <= 24ms`, `step <= 1.15/frame`) so the
 *   monumental counter counts smoothly `00 → 01 → 02 ... → 100` while a GPU-animated liquid tide
 *   wave rises inside the numerals — zero jumps, zero freezes.
 * - Holds a brief 180ms luminous beat at `100`, then lifts away in a 2-layer curved ocean-wave
 *   curtain (warm coastal sand `#F4EFE6` leading a deep sea-teal `#0E3B43` trailing wave crest).
 */
export function Preloader() {
  const [gone, setGone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const seaVeilRef = useRef<HTMLDivElement>(null);
  const seaEdgeRef = useRef<SVGPathElement>(null);
  const sandVeilRef = useRef<HTMLDivElement>(null);
  const sandEdgeRef = useRef<SVGPathElement>(null);
  const numWrapRef = useRef<HTMLDivElement>(null);
  const ghostTextRef = useRef<SVGTextElement>(null);
  const fillTextRef = useRef<SVGTextElement>(null);
  const tideLevelRef = useRef<SVGGElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const stageRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    initEnv();
    startPasangPreload();

    const el = rootRef.current;
    if (!el || env.reduced) {
      oceanState.held = false;
      const offHero = onHeroReady(() => {
        fireIntro();
        setGone(true);
      });
      const fallback = window.setTimeout(() => {
        fireIntro();
        setGone(true);
      }, 240);
      return () => {
        offHero();
        window.clearTimeout(fallback);
      };
    }

    lenisRef.current?.stop();
    oceanState.held = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const ready = {
      fonts: false,
      hero: false,
      ocean: oceanState.ready,
      assetsDone: getPasangPreloadSnapshot().done,
    };

    let assetSnap = getPasangPreloadSnapshot();
    let alive = true;

    document.fonts?.ready.then(() => {
      if (alive) ready.fonts = true;
    });
    const offHero = onHeroReady(() => {
      if (alive) ready.hero = true;
    });
    const onOceanReady = () => {
      if (alive) ready.ocean = true;
    };
    window.addEventListener("ocean:ready", onOceanReady, { once: true });

    const offAssets = onPasangPreloadProgress((snap) => {
      if (!alive) return;
      assetSnap = snap;
      if (snap.done) ready.assetsDone = true;
    });

    // Safety ceiling (7.5 s): never trap the visitor if WebGL or a slow network stalls.
    const giveUp = window.setTimeout(() => {
      ready.fonts = true;
      ready.hero = true;
      ready.ocean = true;
      ready.assetsDone = true;
    }, 7500);

    let rafId = 0;
    let lastTs = performance.now();
    let displayVal = 0;
    let shown = -1;
    let shownStage = "";
    let reached100At: number | null = null;
    let exiting = false;
    let exitTl: gsap.core.Timeline | null = null;

    const exit = () => {
      if (exiting) return;
      exiting = true;
      window.cancelAnimationFrame(rafId);

      // Resume live WebGL wave shimmer right before the curtain rises so the sea is already alive!
      oceanState.textDirty = true;
      oceanState.held = false;

      const fadeNodes = el.querySelectorAll("[data-pre-fade]");
      const sandVeil = sandVeilRef.current;
      const sandEdge = sandEdgeRef.current;
      const seaVeil = seaVeilRef.current;
      const seaEdge = seaEdgeRef.current;

      exitTl = gsap.timeline({
        onComplete: () => {
          document.body.style.overflow = prevOverflow;
          lenisRef.current?.start();
          setGone(true);
        },
      });

      exitTl.to(fadeNodes, { opacity: 0, y: -18, duration: 0.36, ease: "power2.in" }, 0);

      // Layer 1 (Front): Warm sand swells into a soft wave crest and lifts upward
      if (sandEdge) {
        exitTl.to(
          sandEdge,
          { attr: { d: "M0 0 H100 V2 C72 26 28 26 0 2 Z" }, duration: 0.38, ease: "power2.out" },
          0.06,
        );
      }
      if (sandVeil) {
        exitTl.to(sandVeil, { yPercent: -124, duration: 0.84, ease: "power3.inOut" }, 0.14);
      }

      // Layer 2 (Back): Deep sea-teal trailing wave glides smoothly up behind the sand
      if (seaEdge) {
        exitTl.to(
          seaEdge,
          { attr: { d: "M0 0 H100 V2 C68 26 32 26 0 2 Z" }, duration: 0.38, ease: "power2.out" },
          0.16,
        );
      }
      if (seaVeil) {
        exitTl.to(seaVeil, { yPercent: -124, duration: 0.84, ease: "power3.inOut" }, 0.28);
      }

      exitTl.add(fireIntro, 0.56);
    };

    const tick = (now: number) => {
      if (!alive || exiting) return;
      if (oceanState.ready) ready.ocean = true;

      // Clamp dt <= 24ms so hydration work NEVER causes the numeral to skip numbers!
      const dt = Math.min(Math.max(now - lastTs, 4), 24) / 1000;
      lastTs = now;

      const assetRatio =
        assetSnap.total > 0 ? Math.min(1, assetSnap.loaded / assetSnap.total) : 1;
      const allReady = ready.fonts && ready.hero && ready.ocean && ready.assetsDone;

      const realTarget = allReady
        ? 100
        : Math.min(
            98,
            (ready.fonts ? 12 : 0) +
              (ready.hero ? 8 : 0) +
              assetRatio * 65 +
              (ready.ocean ? 15 : 0),
          );

      // Velocity-clamped 1-by-1 smooth glide (max ~68%/s, hard step cap <= 1.15 per frame)
      if (displayVal < realTarget) {
        const gap = realTarget - displayVal;
        const desiredStep = Math.min(gap, (gap * 4.8 + 26) * dt);
        const clampedStep = Math.min(desiredStep, 68 * dt, 1.15);
        displayVal = Math.min(realTarget, displayVal + Math.max(clampedStep, 0));
      }
      if (allReady && realTarget - displayVal < 0.08) {
        displayVal = 100;
      }

      const norm = Math.max(0, Math.min(1, displayVal / 100));
      const v = Math.min(100, Math.floor(displayVal + 0.001));

      if (v !== shown) {
        shown = v;
        const label = String(v).padStart(2, "0");
        if (ghostTextRef.current) ghostTextRef.current.textContent = label;
        if (fillTextRef.current) fillTextRef.current.textContent = label;
      }

      // Smooth 60 FPS vertical tide rise inside the SVG numeral mask (y: 144 -> 12 covers baseline -> cap)
      if (tideLevelRef.current) {
        const levelY = 144 - norm * 132;
        tideLevelRef.current.setAttribute("transform", `translate(0 ${levelY.toFixed(2)})`);
      }

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${norm.toFixed(4)})`;
      }

      let nextStage: string;
      if (v >= 100 && allReady) {
        nextStage = "SURFACE & TIDE READY · 100%";
      } else if (assetSnap.heroLoaded < assetSnap.heroTotal) {
        nextStage = `READING SKY & SEA · ${assetSnap.heroLoaded}/${assetSnap.heroTotal}`;
      } else if (assetSnap.loaded < assetSnap.total) {
        nextStage = `LOADING DEEP SPECIMENS · ${assetSnap.loaded}/${assetSnap.total}`;
      } else if (!ready.ocean) {
        nextStage = "WARMING OCEAN SURFACE";
      } else {
        nextStage = "ALIGNING SUN · MOON · TIDE";
      }
      if (stageRef.current && nextStage !== shownStage) {
        shownStage = nextStage;
        stageRef.current.textContent = nextStage;
      }

      if (v >= 100 && allReady) {
        if (reached100At === null) {
          reached100At = now;
          if (numWrapRef.current) {
            gsap.to(numWrapRef.current, {
              scale: 1.028,
              duration: 0.16,
              ease: "power2.out",
            });
          }
        }
        // Brief 180ms luminous beat at 100 before lifting the 2-layer ocean-wave curtain
        if (now - reached100At >= 180) {
          exit();
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      alive = false;
      window.cancelAnimationFrame(rafId);
      exitTl?.kill();
      offHero();
      offAssets();
      window.removeEventListener("ocean:ready", onOceanReady);
      window.clearTimeout(giveUp);
      oceanState.held = false;
      document.body.style.overflow = prevOverflow;
      lenisRef.current?.start();
    };
  }, []);

  if (gone) return null;

  return (
    <div ref={rootRef} className="preloader fixed inset-0 z-[80] overflow-hidden" aria-hidden="true">
      {/* Layer 2 (Back): Deep Sea-Teal Trailing Wave Curtain */}
      <div
        ref={seaVeilRef}
        className="pointer-events-none absolute inset-0 overflow-visible bg-[#0E3B43] will-change-transform"
      >
        <svg
          className="absolute top-full left-0 h-[14vh] w-full"
          viewBox="0 0 100 26"
          preserveAspectRatio="none"
        >
          <path ref={seaEdgeRef} d="M0 0 H100 V0 C68 0 32 0 0 0 Z" fill="#0E3B43" />
        </svg>
      </div>

      {/* Layer 1 (Front): Warm Coastal Sand Veil with Liquid Rising-Tide Numerals */}
      <div
        ref={sandVeilRef}
        className="relative flex h-full w-full flex-col overflow-visible bg-[var(--color-sand)] text-[var(--color-ink)] will-change-transform"
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
          <p className="mono opacity-70" data-pre-fade="">
            Nº 01 · PASANG
          </p>

          {/* Monumental rising-tide counter filled by a continuously undulating SVG liquid wave */}
          <div
            ref={numWrapRef}
            className="w-[min(82vw,24rem)] select-none will-change-transform sm:w-[27rem]"
            data-pre-fade=""
          >
            <svg viewBox="0 0 320 170" className="block h-auto w-full overflow-visible">
              <defs>
                <linearGradient id="pasang-tide-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1E6673" />
                  <stop offset="48%" stopColor="#0E3B43" />
                  <stop offset="100%" stopColor="#08242B" />
                </linearGradient>
                <mask id="pasang-tide-mask" maskUnits="userSpaceOnUse" x="-40" y="-40" width="400" height="260">
                  <g ref={tideLevelRef} transform="translate(0 144)">
                    {/* Seamless 160px-period sinusoidal tide surface gliding horizontally on GPU */}
                    <path
                      className="preloader-wave-slide"
                      fill="#ffffff"
                      d="M 0 0 Q 40 -10 80 0 T 160 0 T 240 0 T 320 0 T 400 0 T 480 0 L 480 220 L 0 220 Z"
                    />
                  </g>
                </mask>
              </defs>

              <text
                ref={ghostTextRef}
                x="160"
                y="136"
                textAnchor="middle"
                fill="var(--color-ink)"
                fillOpacity="0.14"
                fontSize="148"
                fontFamily="var(--font-fraunces), Georgia, serif"
                fontWeight="300"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                00
              </text>

              <text
                ref={fillTextRef}
                x="160"
                y="136"
                textAnchor="middle"
                fill="url(#pasang-tide-grad)"
                mask="url(#pasang-tide-mask)"
                fontSize="148"
                fontFamily="var(--font-fraunces), Georgia, serif"
                fontWeight="300"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                00
              </text>
            </svg>
          </div>

          <div className="flex w-56 flex-col items-center gap-3 text-center" data-pre-fade="">
            <div className="relative h-px w-full overflow-hidden bg-[var(--color-ink)]/15">
              <span
                ref={barRef}
                style={{ transform: "scaleX(0)" }}
                className="block h-full w-full origin-left bg-[#0E3B43] will-change-transform"
              />
            </div>
            <p
              ref={stageRef}
              className="mono text-[10px] tracking-[0.14em] opacity-75"
            >
              READING SKY &amp; SEA · 0/4
            </p>
          </div>
        </div>

        <svg
          className="pointer-events-none absolute top-full left-0 h-[14vh] w-full"
          viewBox="0 0 100 26"
          preserveAspectRatio="none"
        >
          <path ref={sandEdgeRef} d="M0 0 H100 V0 C72 0 28 0 0 0 Z" fill="var(--color-sand)" />
        </svg>
      </div>
    </div>
  );
}
