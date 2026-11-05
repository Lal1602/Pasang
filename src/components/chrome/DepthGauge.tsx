"use client";

import { useEffect, useRef, type RefObject } from "react";
import { depth } from "@/lib/depth";
import { clamp } from "@/lib/math";
import { addTick } from "@/lib/ticker";

const DIGITS = 5;
const MAX = 10935;
/** Rail position: log scale so the first metres and the last kilometres both read. */
const railT = (m: number) => clamp(Math.log10(1 + m) / Math.log10(1 + MAX));

function Odometer({ cols }: { cols: RefObject<(HTMLSpanElement | null)[]> }) {
  return (
    <span className="odo tabular-nums">
      {Array.from({ length: DIGITS }, (_, i) => (
        <span key={i} className="contents">
          {i === 2 ? <span className="opacity-60">,</span> : null}
          <span
            className="odo-col"
            ref={(el) => {
              cols.current[i] = el;
            }}
          >
            {Array.from({ length: 10 }, (_, n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * Fixed depth readout. Wide screens (xl): a left rail with a sliding marker and
 * rolling digits; below that the rail would crowd the copy's first column, so a
 * compact pill. Writes the DOM only when a digit or the
 * zone actually changes.
 */
export function DepthGauge() {
  const cols = useRef<(HTMLSpanElement | null)[]>([]);
  const mobileCols = useRef<(HTMLSpanElement | null)[]>([]);
  const marker = useRef<HTMLDivElement>(null);
  const zone = useRef<HTMLSpanElement>(null);
  const zoneMobile = useRef<HTMLSpanElement>(null);
  const atm = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let lastM = -1;
    let lastZone = "";
    let lastT = -1;
    const lastDigits = new Array(DIGITS).fill(-1);
    const lastDim: (boolean | null)[] = new Array(DIGITS).fill(null);
    return addTick(() => {
      const m = Math.round(depth.metres);
      if (m !== lastM) {
        lastM = m;
        const s = String(m).padStart(DIGITS, "0");
        for (let i = 0; i < DIGITS; i++) {
          const n = Number(s[i]);
          const a = cols.current[i];
          const b = mobileCols.current[i];
          if (n !== lastDigits[i]) {
            lastDigits[i] = n;
            const y = `translate3d(0, ${-n}em, 0)`;
            if (a) a.style.transform = y;
            if (b) b.style.transform = y;
          }
          // Leading zeros are dimmed; re-evaluated even when this digit didn't change.
          const dim = s.slice(0, i + 1).replace(/0/g, "") === "" && i < DIGITS - 1;
          if (dim !== lastDim[i]) {
            lastDim[i] = dim;
            if (a) a.style.opacity = dim ? "0.3" : "1";
            if (b) b.style.opacity = dim ? "0.3" : "1";
          }
        }
        if (atm.current) atm.current.textContent = (1 + m / 10.06).toFixed(m < 100 ? 1 : 0);
      }
      const t = Math.round(railT(depth.metres) * 1000) / 1000;
      if (t !== lastT && marker.current) {
        lastT = t;
        marker.current.style.transform = `translate3d(0, ${(t * 100).toFixed(2)}cqh, 0)`;
      }
      if (depth.zone !== lastZone) {
        lastZone = depth.zone;
        if (zone.current) zone.current.textContent = depth.zone;
        if (zoneMobile.current) zoneMobile.current.textContent = depth.zone;
      }
    });
  }, []);

  return (
    <>
      <aside
        className="gauge pointer-events-none fixed left-[var(--gutter)] top-1/2 z-40 hidden -translate-y-1/2 xl:flex xl:flex-col xl:gap-4"
        aria-label="Depth"
      >
        <p className="mono opacity-70">Depth</p>
        <p className="font-mono text-[0.95rem] leading-none tracking-tight">
          <Odometer cols={cols} />
          <span className="ml-1 opacity-70">m</span>
        </p>
        <div className="relative h-[34vh] w-3 [container-type:size]">
          <div className="absolute inset-y-0 left-0 w-px bg-current opacity-30" />
          <div className="gauge-ticks absolute inset-y-0 left-0 w-2 opacity-40" />
          <div ref={marker} className="absolute -left-[3px] top-0 h-px w-3 will-change-transform">
            <div className="size-[7px] -translate-y-1/2 rounded-full bg-[var(--color-coral)]" />
          </div>
        </div>
        <p className="mono max-w-[6.5rem] leading-tight">
          <span ref={zone}>Sekarang</span>
          <br />
          <span className="opacity-70">
            <span ref={atm}>1.0</span> atm
          </span>
        </p>
      </aside>

      <div
        className="gauge gauge-pill pointer-events-none fixed bottom-4 left-[var(--gutter)] z-40 flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[0.7rem] xl:hidden"
        aria-hidden="true"
      >
        <Odometer cols={mobileCols} />
        <span className="opacity-70">m ·</span>
        <span ref={zoneMobile} className="uppercase tracking-wider">
          Sekarang
        </span>
      </div>
    </>
  );
}
