"use client";

import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import { env, initEnv } from "@/lib/env";
import { markHeroReady, onIntro } from "@/lib/intro";
import { lerp } from "@/lib/math";
import { oceanState } from "@/lib/ocean-state";
import { pointer } from "@/lib/pointer";
import { scroll } from "@/lib/scroll";
import { useSky } from "@/lib/sky-store";
import { addTick } from "@/lib/ticker";

const WORD = "Pasang";

/**
 * The headline sits across the horizon. Its waterline is the live tide:
 * high water covers more of the word. The DOM keeps everything above the
 * water (crisp, accessible); the shader draws the refracted rest.
 * Characters carry delicate maritime buoyancy while keeping the waterline seam locked.
 */
export function HeroTitle() {
  const sky = useSky();
  const wrap = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const tide = sky?.tide.height ?? 0.5;
  const daylight = sky?.sky.daylight ?? 1;

  // Waterline from tide height, kept in sync with the ocean and re-measured once webfonts settle.
  useEffect(() => {
    const h1 = title.current;
    const box = wrap.current;
    const section = box?.closest("section");
    if (!h1 || !box || !section) return;
    let alive = true;
    const place = () => {
      if (!alive) return;
      const h = h1.offsetHeight;
      const cut = h * lerp(0.92, 0.6, tide);
      box.style.setProperty("--cut", `${cut.toFixed(1)}px`);
      const top = h1.getBoundingClientRect().top + window.scrollY;
      oceanState.heroWater = top + cut;
      section.style.setProperty("--wl", `${(top + cut - section.getBoundingClientRect().top - window.scrollY).toFixed(1)}px`);
      oceanState.textDirty = true;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(h1);
    window.addEventListener("resize", place, { passive: true });
    document.fonts?.ready.then(place);
    return () => {
      alive = false;
      ro.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [tide]);

  // Day or night decides whether type over the sky (and the header over it) is dark or light.
  // Deeper twilight/dusk uses luminous shell ink for high editorial contrast.
  useEffect(() => {
    const section = wrap.current?.closest("section");
    if (!section) return;
    const light = daylight > 0.55;
    section.dataset.theme = light ? "light" : "dark";
    document.documentElement.style.setProperty("--sky-ink", light ? "var(--color-ink)" : "var(--color-shell)");
  }, [daylight]);

  // Subtle living swell buoyancy on each letter once the entrance choreography settles.
  useEffect(() => {
    initEnv();
    const h1 = title.current;
    if (!h1 || env.reduced) return;
    const chars = Array.from(h1.querySelectorAll<HTMLElement>("[data-ch]"));
    let active = false;
    let tid = 0;
    const offIntro = onIntro(() => {
      tid = window.setTimeout(() => {
        active = true;
      }, 1750);
    });
    const offTick = addTick((time) => {
      if (!active || scroll.y > window.innerHeight * 1.1 || oceanState.held) return;
      const rect = h1.getBoundingClientRect();
      const gust = oceanState.windGust;
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const phase = time * 1.35 + i * 0.62;
        let dy = Math.sin(phase) * (1.4 + gust * 1.6);
        let rot = Math.cos(phase * 0.8) * (0.28 + gust * 0.35);

        if (pointer.active && pointer.type !== "touch") {
          const cx = rect.left + ((i + 0.5) / chars.length) * rect.width;
          const cy = rect.top + rect.height * 0.5;
          const dist = Math.hypot(pointer.x - cx, pointer.y - cy);
          if (dist < 170) {
            const lift = Math.pow(1 - dist / 170, 2);
            dy -= lift * 5.5;
            rot += ((pointer.x - cx) / 170) * lift * -1.4;
          }
        }
        ch.style.transform = `translate3d(0, ${dy.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      }
    });
    return () => {
      window.clearTimeout(tid);
      offIntro();
      offTick();
    };
  }, []);

  // Layered GSAP entrance: atmosphere blooms, letters rise from a living ripple, then extras settle.
  useEffect(() => {
    initEnv();
    const h1 = title.current;
    if (!h1) return;
    const chars = h1.querySelectorAll("[data-ch]");
    const section = h1.closest("section");
    const extras = section?.querySelectorAll("[data-hero-fade]") ?? [];
    const artifacts = section?.querySelectorAll("[data-hero-artifact]") ?? [];
    if (env.reduced) {
      oceanState.textOn = 1;
      oceanState.atmosphereOn = 1;
      markHeroReady();
      return;
    }

    let offIntro = () => {};
    const ctx = gsap.context(() => {
      gsap.set(chars, { y: 0, yPercent: 108 });
      gsap.set(extras, { autoAlpha: 0, y: 22 });
      gsap.set(artifacts, { autoAlpha: 0, scale: 0.86, y: 16 });
      markHeroReady();
      offIntro = onIntro(() => {
        ctx.add(() => {
          gsap
            .timeline({ delay: 0.05 })
            .add(() => {
              oceanState.atmosphereOn = 1;
              // Spawn an organic welcome ripple right at the centre waterline as "Pasang" surfaces
              const w = window.innerWidth;
              const wl = oceanState.heroWater || window.innerHeight * 0.62;
              oceanState.pending.push({ x: w * 0.5, y: wl + 18, s: 0.85 });
            }, 0)
            .to(chars, { yPercent: 0, duration: 1.65, ease: "expo.out", stagger: 0.06 }, 0.06)
            .add(() => {
              oceanState.textDirty = true;
              oceanState.textOn = 1;
            }, 0.72)
            .to(extras, { autoAlpha: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.075 }, 0.34)
            .to(artifacts, { autoAlpha: 1, scale: 1, y: 0, duration: 1.05, ease: "back.out(1.25)", stagger: 0.1 }, 0.55);
        });
      });
    }, section ?? h1);

    return () => {
      offIntro();
      ctx.revert();
    };
  }, []);

  return (
    <div ref={wrap} className="relative">
      <h1
        ref={title}
        data-hero-title=""
        aria-label={WORD}
        className="hero-title display relative whitespace-nowrap text-[var(--sky-ink)]"
      >
        {Array.from(WORD).map((ch, i) => (
          <span key={i} data-ch="" className="inline-block will-change-transform" aria-hidden="true">
            {ch}
          </span>
        ))}
      </h1>
      <span className="hero-ghost display pointer-events-none absolute inset-0 whitespace-nowrap" aria-hidden="true">
        {WORD}
      </span>
    </div>
  );
}
