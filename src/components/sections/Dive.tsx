"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Fragment, useEffect, useRef } from "react";
import { dive, zones } from "@/content/copy";
import { env, initEnv } from "@/lib/env";
import { oceanState } from "@/lib/ocean-state";
import { ZoneLabel } from "../ui/text";
import { DiveAtmosphere } from "./dive/DiveAtmosphere";

/**
 * 04 · Selam — the macro moment. Pinned while the waterline climbs over the
 * whole screen; the breath you were holding rises away and "Selam" focuses
 * out of the liquid light with glass bubbles, sunlit motes, and distant fish.
 */
export function Dive() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    initEnv();
    gsap.registerPlugin(ScrollTrigger);
    const el = section.current;
    if (!el) return;

    if (env.reduced) {
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => (oceanState.dive = self.progress),
      });
      return () => st.kill();
    }

    const ctx = gsap.context(() => {
      const chars = el.querySelectorAll("[data-breath] .inline-block");
      const underTitle = el.querySelectorAll("[data-under-title]");
      const underMeta = el.querySelectorAll("[data-under-meta]");
      const underRule = el.querySelectorAll("[data-under-rule]");
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "+=190%",
          pin: true,
          scrub: 0.8,
          onUpdate: (self) => (oceanState.dive = self.progress),
          onLeaveBack: () => (oceanState.dive = 0),
        },
      });
      tl.fromTo(
        chars,
        { yPercent: 0, opacity: 1 },
        {
          yPercent: (i) => -160 - (i % 5) * 40,
          opacity: 0,
          scale: 0.4,
          rotate: (i) => (i % 2 ? 18 : -14),
          stagger: { each: 0.018, from: "random" },
          duration: 0.35,
        },
        0.22,
      );
      tl.fromTo(
        underRule,
        { scaleX: 0, opacity: 0 },
        { scaleX: 1, opacity: 0.55, duration: 0.24, ease: "power2.out" },
        0.54,
      );
      tl.fromTo(
        underTitle,
        { yPercent: 28, scale: 0.95, opacity: 0, filter: "blur(10px)" },
        { yPercent: 0, scale: 1, opacity: 1, filter: "blur(0px)", duration: 0.32, ease: "power2.out" },
        0.56,
      );
      tl.fromTo(
        underMeta,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.24, stagger: 0.06, ease: "power2.out" },
        0.66,
      );
      tl.to({}, { duration: 0.14 });
    }, el);
    return () => ctx.revert();
  }, []);

  const z = zones[3];
  return (
    <section
      ref={section}
      id="dive"
      className="zone relative flex h-svh min-h-[560px] flex-col overflow-hidden text-[var(--color-shell)]"
      suppressHydrationWarning
      data-depth-from="0"
      data-depth-to="5"
      data-zone={z.id_name}
      data-zone-en={z.en}
      data-theme="dark"
      data-cursor-hint="Ripple"
    >
      <DiveAtmosphere />

      <div className="wrap grid-12 relative z-10 pt-[clamp(5.5rem,13vh,8rem)]">
        <div className="col-span-12 lg:col-span-10 lg:col-start-2">
          <ZoneLabel index={4} id={z.id_name} en={z.en} depth={z.depth} />
        </div>
      </div>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center text-center">
        <p data-breath="" className="display text-[clamp(2.8rem,1rem+7vw,8rem)] text-[var(--sky-ink)]">
          <span className="sr-only">{dive.breath}</span>
          {dive.breath.split(" ").map((word, w, words) => (
            <Fragment key={w}>
              <span className="whitespace-nowrap" aria-hidden="true">
                {Array.from(word).map((ch, i) => (
                  <span key={i} className="inline-block">
                    {ch}
                  </span>
                ))}
              </span>
              {w < words.length - 1 ? " " : null}
            </Fragment>
          ))}
        </p>

        <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center">
          <div className="dive-float flex flex-col items-center gap-3">
            <span
              data-under-rule=""
              className="mb-1 flex items-center gap-3 opacity-0 [html[data-motion=reduce]_&]:opacity-55"
              aria-hidden="true"
            >
              <span className="h-px w-10 bg-current opacity-60 sm:w-16" />
              <span className="size-1.5 rotate-45 border border-current opacity-85" />
              <span className="h-px w-10 bg-current opacity-60 sm:w-16" />
            </span>

            <p
              data-under-title=""
              className="dive-word display display-italic text-[clamp(4.5rem,2rem+12vw,14rem)] leading-[0.94] opacity-0 [html[data-motion=reduce]_&]:opacity-100"
            >
              {dive.under}
            </p>

            <p
              data-under-meta=""
              className="mono tracking-[0.14em] opacity-0 [html[data-motion=reduce]_&]:opacity-85"
            >
              {dive.underEn}
            </p>

            <p
              data-under-meta=""
              className="mono mt-3 border-t border-current/20 pt-2.5 text-[0.62rem] tracking-[0.14em] text-[var(--color-shell)]/75 opacity-0 [html[data-motion=reduce]_&]:opacity-75"
            >
              {dive.telemetry}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
