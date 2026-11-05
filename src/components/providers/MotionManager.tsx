"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { SplitText as SplitTextT } from "gsap/SplitText";
import { useEffect } from "react";
import { env, initEnv } from "@/lib/env";
import { isHydrated } from "@/lib/hydrated";

/** After this long, wire anything still waiting, hydrated or not. */
const GIVE_UP_MS = 8000;

/**
 * One place that wires every markup-only motion primitive on the page:
 * [data-lines] masked headline lines, [data-reveal] SplitText paragraphs,
 * [data-fade] fade-ups, [data-scrub-words] word-by-word scrub and
 * [data-speed] parallax. Sections stay server components.
 * Built on idle, with SplitText fetched then: nothing it animates is in the
 * first viewport, so splitting and trigger setup stay off the critical path.
 * An element is only touched once React has hydrated it (zones hydrate in
 * their own Suspense boundaries); the rest are picked up on later idle passes.
 */
export function MotionManager() {
  useEffect(() => {
    initEnv();
    gsap.registerPlugin(ScrollTrigger);
    const root = document.documentElement;
    const splits: SplitTextT[] = [];
    let ctx: gsap.Context | null = null;
    let cancelled = false;

    const idle = (fn: () => void, timeout: number) =>
      window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout }) : window.setTimeout(fn, timeout / 4);
    const cancelIdle = (id: number) =>
      window.cancelIdleCallback ? window.cancelIdleCallback(id) : window.clearTimeout(id);

    const lines = (el: HTMLElement) => {
      // y: 0 so GSAP ignores the CSS pre-hide transform it would otherwise parse as an offset.
      gsap.fromTo(
        el.querySelectorAll(".line"),
        { y: 0, yPercent: 115, rotate: 2.5 },
        {
          yPercent: 0,
          rotate: 0,
          duration: 1.5,
          ease: "expo.out",
          stagger: 0.09,
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        },
      );
    };

    const fade = (el: HTMLElement) => {
      gsap.from(el, {
        y: 40,
        autoAlpha: 0,
        duration: 1.3,
        ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 92%", once: true },
      });
    };

    const scrub = (el: HTMLElement) => {
      gsap.fromTo(
        el.querySelectorAll(".w"),
        { opacity: 0.14 },
        {
          opacity: 1,
          stagger: 0.1,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 50%", scrub: 0.6 },
        },
      );
    };

    const parallax = (el: HTMLElement) => {
      const speed = parseFloat(el.dataset.speed ?? "0");
      gsap.fromTo(
        el,
        { yPercent: -speed * 50 },
        {
          yPercent: speed * 50,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
        },
      );
    };

    let job = 0;
    const build = async () => {
      const { SplitText } = await import("gsap/SplitText");
      if (cancelled) return;
      gsap.registerPlugin(SplitText);
      ctx = gsap.context(() => {});

      const reveal = (el: HTMLElement) => {
        if (env.reduced) {
          el.style.visibility = "visible";
          return;
        }
        el.style.visibility = "hidden";
        splits.push(
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            // Lines only, so the words stay readable; aria-label on <p> is not allowed.
            aria: "none",
            autoSplit: true,
            onSplit(self) {
              el.style.visibility = "visible";
              return gsap.from(self.lines, {
                yPercent: 105,
                duration: 1.25,
                ease: "expo.out",
                stagger: 0.07,
                scrollTrigger: { trigger: el, start: "top 90%", once: true },
              });
            },
          }),
        );
      };

      const waiting = new Map<HTMLElement, (el: HTMLElement) => void>();
      const kinds: [string, (el: HTMLElement) => void][] = env.reduced
        ? [["[data-reveal]", reveal]]
        : [
            ["[data-lines]", lines],
            ["[data-fade]", fade],
            ["[data-scrub-words]", scrub],
            ["[data-speed]", parallax],
            ["[data-reveal]", reveal],
          ];
      for (const [selector, setup] of kinds) {
        document.querySelectorAll<HTMLElement>(selector).forEach((el) => waiting.set(el, setup));
      }

      const started = performance.now();
      const pass = () => {
        if (cancelled) return;
        const force = performance.now() - started > GIVE_UP_MS;
        let wired = 0;
        ctx?.add(() => {
          for (const [el, setup] of waiting) {
            if (!force && !isHydrated(el)) continue;
            waiting.delete(el);
            setup(el);
            wired++;
          }
        });
        root.setAttribute("data-motion-ready", "");
        if (wired) ScrollTrigger.refresh();
        if (waiting.size) job = idle(pass, 400);
      };
      pass();
    };

    job = idle(() => void build(), 1200);
    return () => {
      cancelled = true;
      cancelIdle(job);
      ctx?.revert();
      splits.forEach((s) => s.revert());
    };
  }, []);

  return null;
}
