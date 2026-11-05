"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Fragment, useEffect, useRef } from "react";
import { dive, zones } from "@/content/copy";
import { env, initEnv } from "@/lib/env";
import { seeded } from "@/lib/math";
import { oceanState } from "@/lib/ocean-state";
import { ZoneLabel } from "../ui/text";

const rand = seeded(7);
const BUBBLES = Array.from({ length: 22 }, () => ({
  left: `${(rand() * 100).toFixed(2)}%`,
  size: 6 + rand() * 26,
  delay: rand(),
  speed: 0.6 + rand() * 0.8,
}));

/**
 * 04 · Selam — the macro moment. Pinned while the waterline climbs over the
 * whole screen; the breath you were holding rises away as bubbles.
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
      const under = el.querySelectorAll("[data-under]");
      const bubbles = el.querySelectorAll<HTMLElement>("[data-bubble]");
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
      tl.fromTo(chars, { yPercent: 0, opacity: 1 }, {
        yPercent: (i) => -160 - (i % 5) * 40,
        opacity: 0,
        scale: 0.4,
        rotate: (i) => (i % 2 ? 18 : -14),
        stagger: { each: 0.018, from: "random" },
        duration: 0.35,
      }, 0.22);
      bubbles.forEach((b, i) => {
        const d = BUBBLES[i];
        tl.fromTo(b, { y: "30vh", opacity: 0 }, { y: `${-110 * d.speed}vh`, opacity: 0.9, duration: 0.55, ease: "power1.in" }, 0.15 + d.delay * 0.3);
        tl.to(b, { opacity: 0, duration: 0.1 }, ">-0.1");
      });
      tl.fromTo(under, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.25, stagger: 0.05, ease: "power2.out" }, 0.62);
      tl.to({}, { duration: 0.15 });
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
    >
      <div className="wrap grid-12 pt-[clamp(5.5rem,13vh,8rem)]">
        <div className="col-span-12 lg:col-span-10 lg:col-start-2">
          <ZoneLabel index={4} id={z.id_name} en={z.en} depth={z.depth} />
        </div>
      </div>
      <div className="relative flex flex-1 flex-col items-center justify-center text-center">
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
        <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center gap-2">
          <p data-under="" className="display display-italic text-[clamp(4.5rem,2rem+12vw,14rem)] leading-none opacity-0 [html[data-motion=reduce]_&]:opacity-100">
            {dive.under}
          </p>
          <p data-under="" className="mono opacity-0 [html[data-motion=reduce]_&]:opacity-80">
            {dive.underEn}
          </p>
        </div>
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {BUBBLES.map((b, i) => (
            <span
              key={i}
              data-bubble=""
              className="dive-bubble absolute bottom-0 rounded-full opacity-0"
              style={{ left: b.left, width: b.size, height: b.size }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
