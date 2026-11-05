"use client";

import { useEffect, useRef } from "react";
import { cup } from "@/content/copy";
import { cupScale, useCupName } from "@/lib/cup";
import { depth } from "@/lib/depth";
import { env, initEnv } from "@/lib/env";
import { addTick } from "@/lib/ticker";
import { CupArt } from "../stickers/shapes";

/** Zone indices from the dive (3) to the abyss (7). */
const FIRST = 3;
const LAST = 7;

/**
 * The signed cup rides down in the corner, shrinking with the pressure.
 * One element, written only while visible.
 */
export function CupCompanion() {
  const name = useCupName();
  const wrap = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    initEnv();
    const w = wrap.current;
    const b = body.current;
    const l = label.current;
    if (!w || !b || !l) return;
    let shown = false;
    let lastPct = -1;
    return addTick((time) => {
      const show = depth.index >= FIRST && depth.index <= LAST;
      if (show !== shown) {
        shown = show;
        w.dataset.show = show ? "1" : "0";
      }
      if (!show) return;
      const s = cupScale(depth.metres);
      const sway = env.reduced ? 0 : Math.sin(time * 1.2) * 3;
      b.style.transform = `rotate(${sway.toFixed(2)}deg) scale(${s.toFixed(3)})`;
      const pct = Math.round(s * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        l.textContent = `${pct}%`;
      }
    });
  }, []);

  return (
    <div ref={wrap} className="cup-companion pointer-events-none fixed bottom-4 right-[var(--gutter)] z-40 flex w-10 flex-col items-center gap-1 md:bottom-8 md:w-20" data-show="0" aria-hidden="true">
      <div className="flex aspect-[120/124] w-full items-end justify-center">
        <div ref={body} className="w-full origin-bottom will-change-transform">
          <CupArt name={name ?? cup.unsigned} id="cup-companion" />
        </div>
      </div>
      <span className="gauge gauge-pill mono whitespace-nowrap rounded-full px-2 py-0.5 text-[0.55rem] md:text-[0.6rem]">
        Cup <span ref={label}>100%</span>
      </span>
    </div>
  );
}
