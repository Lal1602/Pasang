"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect } from "react";
import { setSoundEnvironment } from "@/lib/audio";
import { depth, measureDepth, surfaceAt, updateDepth } from "@/lib/depth";
import { env, initEnv } from "@/lib/env";
import { lerp, smoothstep } from "@/lib/math";
import { oceanState } from "@/lib/ocean-state";
import { installPointer } from "@/lib/pointer";
import { lenisRef, scroll } from "@/lib/scroll";
import { getSky } from "@/lib/sky-store";
import { addTick } from "@/lib/ticker";

/**
 * Boots the shared runtime: device tier, pointer, Lenis on gsap's ticker,
 * ScrollTrigger sync, the scroll→depth map, the chrome's light/dark surface,
 * abyss "pressure" (scroll gets heavier below 4,000 m), and [data-inview] on
 * zones so their CSS animations only run while they can be seen.
 */
export function Experience() {
  useEffect(() => {
    initEnv();
    installPointer();
    gsap.registerPlugin(ScrollTrigger);
    gsap.ticker.lagSmoothing(0);
    const root = document.documentElement;

    let lenis: Lenis | null = null;
    if (!env.reduced) {
      lenis = new Lenis({ lerp: 0.1, anchors: { offset: 0 }, autoRaf: false, syncTouch: false });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);
    }

    let surface = "";
    const off = addTick((time) => {
      if (lenis) lenis.raf(time * 1000);
      const y = lenis ? lenis.animatedScroll : window.scrollY;
      const v = lenis ? lenis.velocity : y - scroll.y;
      scroll.velocity = v;
      if (v) scroll.direction = v > 0 ? 1 : -1;
      scroll.y = y;
      scroll.limit = lenis ? lenis.limit : root.scrollHeight - window.innerHeight;
      scroll.progress = scroll.limit > 0 ? y / scroll.limit : 0;

      updateDepth(y);
      if (lenis) lenis.options.lerp = lerp(0.1, 0.05, smoothstep(4000, 10935, depth.metres));

      const s = surfaceAt(y);
      if (s !== surface) {
        surface = s;
        root.dataset.surface = s;
      }
      const snap = getSky();
      setSoundEnvironment(depth.metres, snap.tide.range, snap.sky.daylight, oceanState.windGust);
    });

    // Zones hydrate in their own Suspense boundaries, so this can mark a zone
    // before React has hydrated it; the zone elements carry
    // suppressHydrationWarning for exactly this one attribute.
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.toggleAttribute("data-inview", e.isIntersecting)),
      { rootMargin: "10% 0px" },
    );
    document.querySelectorAll(".zone").forEach((z) => io.observe(z));

    const onRefresh = () => measureDepth();
    ScrollTrigger.addEventListener("refresh", onRefresh);
    measureDepth();
    // One refresh once fonts and images have settled, instead of one for each.
    const loaded = new Promise<void>((resolve) =>
      document.readyState === "complete" ? resolve() : window.addEventListener("load", () => resolve(), { once: true }),
    );
    let alive = true;
    Promise.all([document.fonts?.ready, loaded]).then(() => alive && ScrollTrigger.refresh());

    return () => {
      off();
      alive = false;
      io.disconnect();
      ScrollTrigger.removeEventListener("refresh", onRefresh);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, []);

  return null;
}
