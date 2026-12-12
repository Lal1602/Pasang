"use client";

import { useEffect, useState } from "react";
import { midnight } from "@/content/copy";
import { deepState, onFoundChange } from "@/lib/deep";
import { scrollToTarget } from "@/lib/scroll";

const g = midnight.guide;
const SPECIMENS = [
  { id: "angler", ...g.angler },
  { id: "atolla", ...g.atolla },
  { id: "gulper", ...g.gulper },
  { id: "loosejaw", ...g.loosejaw },
  { id: "siphonophore", ...g.siphonophore },
] as const;

const SPECTRUM_MARKERS = [
  { id: "angler", fig: "3a", nm: 470, color: g.angler.glow },
  { id: "atolla", fig: "3b", nm: 475, color: g.atolla.glow },
  { id: "siphonophore", fig: "3e", nm: 480, color: g.siphonophore.glow },
  { id: "gulper", fig: "3c", nm: 600, color: g.gulper.glow },
  { id: "loosejaw", fig: "3d", nm: 705, color: g.loosejaw.glow },
] as const;

/** Normalized 0…100% position along the 400–720 nm visible/far-red scale. */
const nmPct = (nm: number) => `${(((nm - 400) / (720 - 400)) * 100).toFixed(2)}%`;

function useFoundSet() {
  const [found, setFound] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setFound(Array.from(deepState.found));
    sync();
    return onFoundChange(sync);
  }, []);
  return found;
}

/**
 * Interactive oceanographic Field Log at the head of Fig. 3. Each specimen
 * lights up automatically in its true bioluminescent hue once the visitor's
 * lantern lingers over it; clicking any row glides straight to that specimen.
 */
export function FieldLog() {
  const found = useFoundSet();
  const count = found.length;
  const total = SPECIMENS.length;

  return (
    <div className="field-log relative z-30 flex flex-col gap-3 border-t border-[#CFE6DF]/18 pt-3.5">
      <div className="flex items-baseline justify-between gap-4">
        <span className="mono text-[#CFE6DF]/75">{midnight.plate.logTitle}</span>
        <span className="mono tabular-nums text-[#CFE6DF]/90">
          {count} / {total} logged
        </span>
      </div>
      <ul className="flex flex-col divide-y divide-[#CFE6DF]/10" aria-label="Deep-sea specimens">
        {SPECIMENS.map((s) => {
          const seen = found.includes(s.id);
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => scrollToTarget(`#specimen-${s.id}`, { offset: -140, duration: 1.1 })}
                className="field-log-row group flex w-full items-center justify-between gap-3 py-2 text-left transition-colors"
                data-found={seen ? "1" : "0"}
                data-cursor="Find"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="field-log-dot inline-block size-2 shrink-0 rounded-full transition-all duration-500"
                    style={{
                      backgroundColor: s.glow,
                      boxShadow: seen ? `0 0 10px 2px ${s.glow}` : `0 0 4px 0px ${s.glow}`,
                      opacity: seen ? 1 : 0.35,
                    }}
                    aria-hidden="true"
                  />
                  <span className="mono text-[0.62rem] text-[#CFE6DF]/55">{s.fig}</span>
                  <span
                    className={`truncate text-[0.9rem] transition-opacity duration-500 ${
                      seen
                        ? `display text-[#CFE6DF] opacity-95 ${"rank" in s && s.rank ? "" : "display-italic"}`
                        : "mono text-[0.65rem] text-[#CFE6DF]/45 group-hover:text-[#CFE6DF]/75"
                    }`}
                  >
                    {seen ? s.latin : midnight.plate.unidentified}
                  </span>
                </span>
                <span className="mono shrink-0 text-[0.6rem] tabular-nums text-[#CFE6DF]/50 group-hover:text-[#CFE6DF]/85">
                  {seen ? `${s.nm} · ${s.depth}` : s.nm}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mono text-[0.6rem] text-[#CFE6DF]/50" aria-live="polite">
        {count >= total ? midnight.plate.logDone : midnight.plate.logEmpty}
      </p>
    </div>
  );
}

/**
 * Fig. 3i — Bioluminescence emission spectrum (400–720 nm).
 * Layered reveal: the hairline ruler and glowing specimen dots stay subtly
 * visible above the darkness veil (z-[22]) so the right lane always reads as
 * a measured plate, while the editorial note sits under the lantern (z-[5]).
 */
export function SpectrumPlate() {
  const found = useFoundSet();
  const sp = midnight.plate.spectrum;

  return (
    <div className="flex flex-col gap-5">
      {/* Blueprint scale & glowing wavelength markers — gently visible in the dark. */}
      <div className="relative z-[22] flex flex-col gap-3 border-t border-[#CFE6DF]/20 pt-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="mono text-[0.62rem] text-[#CFE6DF]/65">{sp.kicker}</span>
          <span className="mono text-[0.58rem] tabular-nums text-[#CFE6DF]/45">400 – 720 nm</span>
        </div>

        <div className="relative pb-3 pt-6">
          {/* Grouped label cleanly centered above the 470–490 nm blue-cyan cluster */}
          <span
            className="mono pointer-events-none absolute top-0 -translate-x-1/2 whitespace-nowrap text-[0.55rem] tracking-[0.06em] text-[#9EE8DC]/85"
            style={{ left: nmPct(478) }}
          >
            3a · 3b · 3e
          </span>

          {/* Subtle wavelength gradient bar */}
          <div className="spectrum-bar relative h-1.5 w-full rounded-full" aria-hidden="true">
            {/* Highlighted 470–490 nm oceanic blue-cyan transmission window */}
            <span
              className="absolute -inset-y-1.5 rounded-sm border border-[#9EE8DC]/40 bg-[#9EE8DC]/12"
              style={{ left: nmPct(462), width: `calc(${nmPct(496)} - ${nmPct(462)})` }}
            />
          </div>

          {/* Glowing specimen emission pins */}
          {SPECTRUM_MARKERS.map((m) => {
            const seen = found.includes(m.id);
            const inCluster = m.nm < 500;
            // Slightly spread visual dot spacing inside the narrow 470–480 nm box so all three read cleanly.
            const displayNm = m.id === "angler" ? 468 : m.id === "atolla" ? 479 : m.id === "siphonophore" ? 490 : m.nm;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => scrollToTarget(`#specimen-${m.id}`, { offset: -140, duration: 1.1 })}
                className="group absolute top-[calc(1.5rem+3px)] -translate-x-1/2 -translate-y-1/2 p-1"
                style={{ left: nmPct(displayNm) }}
                aria-label={`${m.fig}: ${m.nm} nm`}
                data-cursor={m.fig}
              >
                <span
                  className="block size-2 rounded-full transition-transform duration-300 group-hover:scale-150"
                  style={{
                    backgroundColor: m.color,
                    boxShadow: `0 0 ${seen ? 12 : 6}px ${seen ? 2.5 : 1}px ${m.color}`,
                    opacity: seen ? 1 : 0.7,
                  }}
                />
                {!inCluster ? (
                  <span className="mono pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 text-[0.55rem] text-[#CFE6DF]/80">
                    {m.fig}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="mono flex items-center justify-between gap-2 text-[0.55rem] tabular-nums text-[#CFE6DF]/48">
          <span className="shrink-0">400 nm</span>
          <span className="truncate text-[#9EE8DC]/75">{sp.window}</span>
          <span className="shrink-0 text-[#DB5C48]/85">{sp.privateBand}</span>
        </div>
      </div>

      {/* Explanatory prose sits under the lantern veil (z-[5]) for layered discovery. */}
      <div className="relative z-[5] flex flex-col gap-2">
        <p className="display display-italic text-[1.45rem] leading-[1.1] text-[#CFE6DF]">{sp.title}</p>
        <p className="text-[0.86rem] leading-relaxed text-[#CFE6DF]/80">{sp.body}</p>
      </div>
    </div>
  );
}
