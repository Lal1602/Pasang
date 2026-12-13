"use client";

import { gsap } from "gsap";
import { useEffect } from "react";
import { env, initEnv } from "@/lib/env";
import { oceanState } from "@/lib/ocean-state";
import { scroll } from "@/lib/scroll";
import { addTick } from "@/lib/ticker";

/**
 * Multi-plane GSAP quickTo parallax for hero editorial artifacts and depth layers.
 * Reads the shared smoothed `oceanState.parallaxX/Y` and writes ONLY to outer
 * `[data-hero-depth]` wrappers so inner `[data-sticker]` Draggables remain conflict-free.
 */
export function HeroParallaxRig() {
  useEffect(() => {
    initEnv();
    if (env.reduced) return;

    const section = document.getElementById("now");
    if (!section) return;
    const nodes = Array.from(section.querySelectorAll<HTMLElement>("[data-hero-depth]"));
    if (!nodes.length) return;

    const drivers = nodes.map((el) => {
      const depth = parseFloat(el.dataset.heroDepth ?? "0");
      return {
        depth,
        xTo: gsap.quickTo(el, "x", { duration: 0.72, ease: "power3.out" }),
        yTo: gsap.quickTo(el, "y", { duration: 0.72, ease: "power3.out" }),
      };
    });

    return addTick(() => {
      if (scroll.y > window.innerHeight * 1.15 || oceanState.held) return;
      const px = oceanState.parallaxX;
      const py = oceanState.parallaxY;
      for (const d of drivers) {
        d.xTo(px * d.depth * 18);
        d.yTo(py * d.depth * 11);
      }
    });
  }, []);

  return null;
}
