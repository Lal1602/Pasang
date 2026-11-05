"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import { env, initEnv } from "@/lib/env";
import { fireIntro } from "@/lib/intro";
import { oceanState } from "@/lib/ocean-state";
import { lenisRef } from "@/lib/scroll";

/**
 * "Reading your sky…" — counts to 100 while the fonts arrive, the number
 * filling like a rising tide, then lifts away on a wave. The ocean shader is
 * deliberately not waited for: the hero has a CSS sea that the WebGL one
 * crossfades over. First visit per session only; skipped for reduced motion.
 */
export function Preloader() {
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const edge = useRef<SVGPathElement>(null);

  useEffect(() => {
    initEnv();
    const el = root.current;
    const seen = document.documentElement.hasAttribute("data-seen");
    if (!el || seen || env.reduced) {
      fireIntro();
      const t = window.setTimeout(() => setGone(true), 0);
      return () => window.clearTimeout(t);
    }

    lenisRef.current?.stop();
    oceanState.held = true;
    const ready = { fonts: false };
    const progress = { v: 0 };
    let shown = 0;
    const target = () => (ready.fonts ? 100 : 45);

    document.fonts?.ready.then(() => (ready.fonts = true));
    const giveUp = window.setTimeout(() => (ready.fonts = true), 2200);

    const minEnd = performance.now() + 700;
    let exiting = false;
    // Time-based, so a slow device fills at the same pace as a fast one.
    const tick = (_time: number, deltaMs: number) => {
      if (exiting) return;
      const dt = Math.min(deltaMs, 100) / 1000;
      progress.v += (target() - progress.v) * (1 - Math.exp(-dt * 5)) + dt * 14;
      progress.v = Math.min(progress.v, target());
      const v = Math.min(100, Math.round(progress.v));
      if (v !== shown) {
        shown = v;
        const label = String(v).padStart(2, "0");
        if (count.current) count.current.textContent = label;
        if (ghost.current) ghost.current.textContent = label;
        if (fill.current) fill.current.style.clipPath = `inset(${100 - v}% 0 0 0)`;
      }
      if (v >= 100 && performance.now() > minEnd) exit();
    };
    gsap.ticker.add(tick);

    const exit = () => {
      exiting = true;
      gsap.ticker.remove(tick);
      oceanState.held = false;
      try {
        sessionStorage.setItem("pasang:seen", "1");
      } catch {}
      gsap
        .timeline({
          onComplete: () => {
            lenisRef.current?.start();
            setGone(true);
          },
        })
        .to(el.querySelectorAll("[data-pre-fade]"), { opacity: 0, y: -20, duration: 0.5, ease: "power2.in" }, 0.15)
        .to(edge.current, { attr: { d: "M0 0 H100 V0 C70 26 30 26 0 0 Z" }, duration: 0.5, ease: "power2.in" }, 0.2)
        .to(el, { yPercent: -100, duration: 0.95, ease: "expo.inOut" }, 0.25)
        .to(edge.current, { attr: { d: "M0 0 H100 V0 C70 0 30 0 0 0 Z" }, duration: 0.6, ease: "power2.out" }, 0.9)
        .add(fireIntro, 0.75);
    };

    return () => {
      gsap.ticker.remove(tick);
      window.clearTimeout(giveUp);
      oceanState.held = false;
    };
  }, []);

  if (gone) return null;

  return (
    <div ref={root} className="preloader fixed inset-0 z-[80] flex flex-col bg-[var(--color-sand)] text-[var(--color-ink)]" aria-hidden="true">
      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <p className="mono opacity-70" data-pre-fade="">
          Reading your sky
        </p>
        <p className="display relative text-[clamp(7rem,26vw,18rem)] leading-[0.8] tabular-nums" data-pre-fade="">
          <span ref={ghost} className="text-transparent [-webkit-text-stroke:1px_var(--color-ink)] opacity-40">00</span>
          <span ref={fill} className="absolute inset-0 text-[var(--color-deep)]" style={{ clipPath: "inset(100% 0 0 0)" }}>
            <span ref={count}>00</span>
          </span>
        </p>
        <p className="mono opacity-70" data-pre-fade="">
          Sun · Moon · Tide
        </p>
      </div>
      <svg className="absolute left-0 top-full h-[12vh] w-full" viewBox="0 0 100 26" preserveAspectRatio="none">
        <path ref={edge} d="M0 0 H100 V0 C70 0 30 0 0 0 Z" fill="var(--color-sand)" />
      </svg>
    </div>
  );
}
