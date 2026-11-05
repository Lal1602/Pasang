"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { abyss } from "@/content/copy";
import { env, initEnv } from "@/lib/env";
import { seeded } from "@/lib/math";

const floor = abyss.floor;
/** The floor line sits 1.5rem (--floor-line) above the section's end: y = 32 of this 56-unit-high bed. */
const RIDGE = "M0 32 C120 29 230 35 360 32 S610 28 760 31 S1040 36 1190 32 S1380 29 1440 31";

const rand = seeded(2026);
/** Specks of silt in two tones, each tone one path (two nodes instead of seventy). */
const SILT = (() => {
  const tones = ["", ""];
  for (let i = 0; i < 70; i++) {
    const x = (rand() * 1440).toFixed(1);
    const y = (37 + rand() * 17).toFixed(1);
    tones[rand() > 0.5 ? 1 : 0] += `M${x} ${y}h1.6v1.6h-1.6z`;
  }
  return tones;
})();

function Xenophyophores() {
  return (
    <svg viewBox="0 0 120 60" aria-hidden="true">
      <g fill="rgba(156,197,191,0.08)" stroke="#9CC5BF" strokeOpacity="0.7" strokeWidth="1.3" strokeLinejoin="round">
        <path d="M8 56 C4 40 14 28 26 30 C30 18 46 18 50 30 C60 26 66 40 60 56 Z" />
        <path d="M58 56 C56 44 64 36 74 38 C78 28 92 30 94 40 C104 40 108 50 104 56 Z" />
        <path d="M98 56 C97 50 101 46 106 47 C110 44 117 48 115 56 Z" />
      </g>
      <g stroke="#9CC5BF" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round">
        <path d="M20 44 h2 M32 38 h2 M40 46 h2 M28 50 h2 M70 46 h2 M82 42 h2 M88 50 h2 M106 52 h1" />
      </g>
    </svg>
  );
}

function Amphipod() {
  return (
    <svg viewBox="0 0 60 30" aria-hidden="true">
      <g fill="none" stroke="#CFE6DF" strokeOpacity="0.75" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 20 C10 8 30 4 46 10 C52 12 56 16 54 20 C44 22 20 24 6 20 Z" fill="rgba(207,230,223,0.08)" />
        <path d="M16 10 L18 21 M24 8 L25 22 M32 7 L32 22 M40 8 L39 21" strokeOpacity="0.4" />
        <path d="M14 21 l-3 6 M22 22 l-2 6 M30 22 v6 M38 21 l2 6" />
        <path d="M52 12 q8 -6 7 -10 M53 14 q9 -2 7 -8" />
      </g>
      <circle cx="49" cy="14" r="1.3" fill="#CFE6DF" />
    </svg>
  );
}

/** A resident standing on the floor, its label beside it (above it on phones, where the row is narrow). */
function Resident({ art, width, name, note }: { art: ReactNode; width: string; name: string; note: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col-reverse items-start gap-1.5 md:flex-row md:items-end md:gap-3">
      <div className="shrink-0" style={{ width }}>
        {art}
      </div>
      <div className="flex min-w-0 flex-col gap-1 pb-1">
        <span className="mono">{name}</span>
        <span className="hidden text-[0.78rem] leading-snug opacity-65 md:block">{note}</span>
      </div>
    </div>
  );
}

/**
 * The bottom of Challenger Deep: the floor line (the plate's 10,935 m), silt,
 * and two of its real residents standing on it in the copy's lane. The
 * sediment puff at the foot of the plumb line is armed here: one
 * IntersectionObserver sets data-touch on the section.
 */
export function Seafloor() {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initEnv();
    const node = el.current;
    const section = node?.closest("section");
    if (!node || !section || env.reduced) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        section.dataset.touch = "";
        io.disconnect();
      },
      { threshold: 0.6 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={el} className="seafloor pointer-events-none absolute inset-x-0 bottom-0 h-[clamp(9rem,14vw,12rem)]">
      <svg className="absolute inset-x-0 bottom-0 h-[3.5rem] w-full" viewBox="0 0 1440 56" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="silt-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9CC5BF" stopOpacity="0.1" />
            <stop offset="1" stopColor="#9CC5BF" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={`${RIDGE} V56 H0 Z`} fill="url(#silt-fill)" />
        <path d={RIDGE} fill="none" stroke="#CFE6DF" strokeOpacity="0.38" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d={SILT[0]} fill="#CFE6DF" opacity="0.16" />
        <path d={SILT[1]} fill="#CFE6DF" opacity="0.34" />
      </svg>

      <div className="wrap grid-12 h-full grid-rows-[100%]">
        {/* md: capped so the row ends before the corner cup. */}
        <div className="col-span-12 flex items-end gap-5 pb-[var(--floor-line)] pl-16 md:max-w-[38rem] lg:col-span-5 lg:col-start-1 lg:max-w-none lg:pl-0 xl:col-span-4 xl:col-start-2">
          <Resident art={<Xenophyophores />} width="clamp(3.4rem,5vw,4.6rem)" name={floor.life[0].name} note={floor.life[0].note} />
          <Resident art={<Amphipod />} width="clamp(2.2rem,2.8vw,2.8rem)" name={floor.life[1].name} note={floor.life[1].note} />
        </div>
      </div>
    </div>
  );
}
