"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import { env, initEnv } from "@/lib/env";
import { fireIntro, onHeroReady } from "@/lib/intro";
import { oceanState } from "@/lib/ocean-state";
import { lenisRef } from "@/lib/scroll";

/**
 * "Reading your sky…" — counts to 100 while fonts, hero layout, and the first
 * WebGL ocean frame settle, the number filling like a rising tide, then lifts
 * away on a wave. Runs at a brisker pace on repeat visits/refreshes so the
 * jumbotron never flashes unhydrated or mid-transition; skipped for reduced motion.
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
    if (!el || env.reduced) {
      const offHero = onHeroReady(() => {
        fireIntro();
        setGone(true);
      });
      const fallback = window.setTimeout(() => {
        fireIntro();
        setGone(true);
      }, 300);
      return () => {
        offHero();
        window.clearTimeout(fallback);
      };
    }

    const seen = document.documentElement.hasAttribute("data-seen");
    lenisRef.current?.stop();
    oceanState.held = true;

    const ready = {
      fonts: false,
      hero: false,
      ocean: oceanState.ready,
    };
    const progress = { v: 0 };
    let shown = 0;

    const allReady = () => ready.fonts && ready.hero && ready.ocean;
    const target = () => {
      if (allReady()) return 100;
      let cap = 28;
      if (ready.hero) cap += 20;
      if (ready.fonts) cap += 24;
      if (ready.ocean) cap += 20;
      return cap;
    };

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

    // Safety ceiling: never trap the visitor if fonts or WebGL fail/stall.
    const giveUp = window.setTimeout(() => {
      ready.fonts = true;
      ready.hero = true;
      ready.ocean = true;
    }, 1800);

    const minEnd = performance.now() + (seen ? 420 : 750);
    const rate = seen ? 9 : 5.5;
    const floorSpeed = seen ? 26 : 16;
    let exiting = false;
    let exitTl: gsap.core.Timeline | null = null;

    const exit = () => {
      if (exiting) return;
      exiting = true;
      gsap.ticker.remove(tick);
      oceanState.textDirty = true;
      oceanState.held = false;
      try {
        sessionStorage.setItem("pasang:seen", "1");
      } catch {}
      exitTl = gsap
        .timeline({
          onComplete: () => {
            lenisRef.current?.start();
            setGone(true);
          },
        })
        .to(el.querySelectorAll("[data-pre-fade]"), { opacity: 0, y: -18, duration: 0.42, ease: "power2.in" }, 0.08)
        .to(edge.current, { attr: { d: "M0 0 H100 V0 C70 26 30 26 0 0 Z" }, duration: 0.45, ease: "power2.in" }, 0.14)
        .to(el, { yPercent: -100, duration: 0.88, ease: "expo.inOut" }, 0.2)
        .to(edge.current, { attr: { d: "M0 0 H100 V0 C70 0 30 0 0 0 Z" }, duration: 0.55, ease: "power2.out" }, 0.8)
        .add(fireIntro, 0.58);
    };

    const tick = (_time: number, deltaMs: number) => {
      if (exiting) return;
      if (oceanState.ready) ready.ocean = true;
      const dt = Math.min(deltaMs, 100) / 1000;
      const cap = target();
      progress.v += (cap - progress.v) * (1 - Math.exp(-dt * rate)) + dt * floorSpeed;
      progress.v = Math.min(progress.v, cap);
      const v = Math.min(100, Math.round(progress.v));
      if (v !== shown) {
        shown = v;
        const label = String(v).padStart(2, "0");
        if (count.current) count.current.textContent = label;
        if (ghost.current) ghost.current.textContent = label;
        if (fill.current) fill.current.style.clipPath = `inset(${100 - v}% 0 0 0)`;
      }
      if (v >= 100 && allReady() && performance.now() > minEnd) exit();
    };
    gsap.ticker.add(tick);

    return () => {
      alive = false;
      gsap.ticker.remove(tick);
      exitTl?.kill();
      offHero();
      window.removeEventListener("ocean:ready", onOceanReady);
      window.clearTimeout(giveUp);
      oceanState.held = false;
      lenisRef.current?.start();
    };
  }, []);

  if (gone) return null;

  return (
    <div ref={root} className="preloader fixed inset-0 z-[80] flex flex-col bg-[var(--color-sand)] text-[var(--color-ink)]" aria-hidden="true">
      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <p className="mono opacity-70" data-pre-fade="">
          Reading your sky
        </p>
        <p className="display relative select-none text-[clamp(7rem,26vw,18rem)] leading-[0.8] tabular-nums" data-pre-fade="">
          <span ref={ghost} className="text-[var(--color-ink)] opacity-15">00</span>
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
