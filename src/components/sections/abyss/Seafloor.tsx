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
    // eslint-disable-next-line @next/next/no-img-element -- decorative seafloor specimen sized by wrapper
    <img
      src="/assets/creatures/xenophyophore.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      loading="lazy"
      className="block h-auto w-full select-none"
    />
  );
}

function Amphipod() {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- decorative seafloor specimen sized by wrapper
    <img
      src="/assets/creatures/amphipod.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      loading="lazy"
      className="block h-auto w-full select-none"
    />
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
