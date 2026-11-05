"use client";

import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import { env, initEnv } from "@/lib/env";
import { onIntro } from "@/lib/intro";
import { lerp } from "@/lib/math";
import { oceanState } from "@/lib/ocean-state";
import { useSky } from "@/lib/sky-store";

const WORD = "Pasang";

/**
 * The headline sits across the horizon. Its waterline is the live tide:
 * high water covers more of the word. The DOM keeps everything above the
 * water (crisp, accessible); the shader draws the refracted rest.
 */
export function HeroTitle() {
  const sky = useSky();
  const wrap = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const tide = sky?.tide.height ?? 0.5;
  const daylight = sky?.sky.daylight ?? 1;

  // Waterline from tide height, kept in sync with the ocean.
  useEffect(() => {
    const h1 = title.current;
    const box = wrap.current;
    const section = box?.closest("section");
    if (!h1 || !box || !section) return;
    const place = () => {
      const h = h1.offsetHeight;
      const cut = h * lerp(0.92, 0.6, tide);
      box.style.setProperty("--cut", `${cut.toFixed(1)}px`);
      const top = h1.getBoundingClientRect().top + window.scrollY;
      oceanState.heroWater = top + cut;
      section.style.setProperty("--wl", `${(top + cut - section.getBoundingClientRect().top - window.scrollY).toFixed(1)}px`);
    };
    place();
    const ro = new ResizeObserver(() => {
      place();
      oceanState.textDirty = true;
    });
    ro.observe(h1);
    return () => ro.disconnect();
  }, [tide]);

  // Day or night decides whether type over the sky (and the header over it) is dark or light.
  useEffect(() => {
    const section = wrap.current?.closest("section");
    if (!section) return;
    const light = daylight > 0.5;
    section.dataset.theme = light ? "light" : "dark";
    document.documentElement.style.setProperty("--sky-ink", light ? "var(--color-ink)" : "var(--color-shell)");
  }, [daylight]);

  // Letters surface out of the water, then their refraction fades in below.
  useEffect(() => {
    initEnv();
    const h1 = title.current;
    if (!h1) return;
    const chars = h1.querySelectorAll("[data-ch]");
    const section = h1.closest("section");
    const extras = section?.querySelectorAll("[data-hero-fade]") ?? [];
    if (env.reduced) {
      oceanState.textOn = 1;
      return;
    }
    gsap.set(chars, { y: 0, yPercent: 105 });
    gsap.set(extras, { autoAlpha: 0, y: 24 });
    return onIntro(() => {
      gsap
        .timeline({ delay: 0.15 })
        .to(chars, { yPercent: 0, duration: 1.8, ease: "expo.out", stagger: 0.07 })
        .add(() => {
          oceanState.textDirty = true;
          oceanState.textOn = 1;
        }, 0.9)
        .to(extras, { autoAlpha: 1, y: 0, duration: 1.2, ease: "expo.out", stagger: 0.08 }, 0.5);
    });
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
          <span key={i} data-ch="" className="inline-block" aria-hidden="true">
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
