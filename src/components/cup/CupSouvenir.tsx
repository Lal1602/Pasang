"use client";

import { cup } from "@/content/copy";
import { cupScale, useCupName } from "@/lib/cup";
import { CupArt } from "../stickers/shapes";

const FINAL = cupScale(10935);
/** CupArt's outline ends 10 units above the bottom of its 124-unit box; line the two cups up on it. */
const LIFT = `${((10 / 124) * (1 - FINAL) * 100).toFixed(2)}%`;
const OUTLINE = "M24 22 H96 L86 108 Q85 114 79 114 H41 Q35 114 34 108 Z";
const RIM = "M22 18 H98 Q100 18 100 21 V25 Q100 27 98 27 H22 Q20 27 20 25 V21 Q20 18 22 18 Z";

/** Return: the cup after the trip to Challenger Deep, standing in the outline of the cup that left. */
export function CupSouvenir() {
  const name = useCupName() ?? cup.unsigned;
  return (
    <figure className="flex flex-col gap-6 border-t border-[var(--color-shell)]/15 pt-8 md:flex-row md:items-end md:gap-12" data-fade="">
      <div className="w-32 shrink-0 md:w-40" aria-hidden="true">
        <div className="relative aspect-[120/124] w-full">
          <svg viewBox="0 0 120 124" className="absolute inset-0 h-full w-full overflow-visible">
            <g fill="none" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1" strokeDasharray="2 4" vectorEffect="non-scaling-stroke">
              <path d={OUTLINE} vectorEffect="non-scaling-stroke" />
              <path d={RIM} vectorEffect="non-scaling-stroke" />
            </g>
          </svg>
          <div className="absolute left-1/2 -translate-x-1/2" style={{ width: `${(FINAL * 100).toFixed(2)}%`, bottom: LIFT }}>
            <CupArt name={name} id="cup-after" />
          </div>
        </div>
        <div className="mono mt-3 flex justify-between gap-2 text-[0.6rem] opacity-70">
          <span>┄ 0 m</span>
          <span>10,935 m</span>
        </div>
      </div>
      <figcaption className="flex max-w-[30rem] flex-col gap-2">
        <span className="mono opacity-70">{cup.souvenirKicker}</span>
        <span className="display text-[clamp(1.6rem,1.2rem+1.5vw,2.4rem)] leading-[1.05]">{cup.souvenirTitle}</span>
        <span className="opacity-70">{cup.souvenirNote}</span>
      </figcaption>
    </figure>
  );
}
