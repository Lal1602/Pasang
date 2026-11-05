"use client";

import { shore } from "@/content/copy";
import { formatClock, useSky } from "@/lib/sky-store";
import { playLapse, stopLapse, useLapse } from "@/lib/tide-lapse";

/**
 * A cross-section of the beach, from spray line to low water, with the sea
 * filled to where the (estimated) tide is right now — or, while "a day of
 * tides" plays, wherever the fast-forwarded clock has it. The beach above
 * floods and drains along with it.
 */
export function TideBands() {
  const sky = useSky();
  const lapse = useLapse();
  const h = lapse.active ? lapse.height : (sky?.tide.height ?? 0.5);
  const rising = lapse.active ? lapse.rising : sky?.tide.rising;
  const ms = lapse.active ? lapse.ms : sky?.ms;
  // Low water sits at the bottom of "Low", high water at the top of "High".
  const level = 4 + h * 71;
  return (
    <figure className="relative" data-fade="" data-lapse={lapse.active ? "" : undefined}>
      <div className="relative h-[clamp(18rem,44vh,26rem)] overflow-hidden rounded-[2rem] border border-[var(--color-ink)]/15">
        <div className="absolute inset-0 grid grid-rows-4">
          {shore.bands.map((b, i) => (
            <div
              key={b.name}
              className="relative flex items-start justify-between border-b border-dashed border-[var(--color-ink)]/15 px-5 py-3 last:border-b-0"
              style={{ background: `color-mix(in srgb, var(--color-wetsand) ${12 + i * 18}%, var(--color-sand))` }}
            >
              <span className="mono">{b.name}</span>
              <span className="mono hidden opacity-70 sm:inline">{b.note}</span>
            </div>
          ))}
        </div>
        <div
          className="tide-water absolute inset-x-0 bottom-0"
          style={{ height: `${level}%` }}
        >
          {/* Two swells at different speeds, the pair lapping up and down. */}
          <div className="tide-lap pointer-events-none absolute inset-x-0 bottom-full h-5" aria-hidden="true">
            <svg className="foam-line foam-slow absolute bottom-0 left-0 h-5 w-[200%] opacity-60" viewBox="0 0 1200 20" preserveAspectRatio="none">
              <path d="M0 12 Q50 3 100 12 T200 12 T300 12 T400 12 T500 12 T600 12 T700 12 T800 12 T900 12 T1000 12 T1100 12 T1200 12 V20 H0 Z" fill="rgba(156,197,191,.5)" />
            </svg>
            <svg className="foam-line absolute bottom-0 left-0 h-4 w-[200%]" viewBox="0 0 1200 16" preserveAspectRatio="none">
              <path d="M0 10 Q75 2 150 10 T300 10 T450 10 T600 10 T750 10 T900 10 T1050 10 T1200 10 V16 H0 Z" fill="rgba(79,154,154,.55)" />
              <path d="M0 10 Q75 2 150 10 T300 10 T450 10 T600 10 T750 10 T900 10 T1050 10 T1200 10" fill="none" stroke="var(--color-shell)" strokeWidth="2" strokeDasharray="14 3 40 2 22 4" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <div className="tide-glint pointer-events-none absolute inset-y-0 left-0 w-[200%]" aria-hidden="true" />
          <p className="mono absolute bottom-full left-1/2 mb-3 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--color-ink)] px-3 py-1 text-[var(--color-shell)]">
            <span className="inline-block size-1.5 rounded-full bg-[var(--color-coral)]" />
            {lapse.active ? `${shore.tideAt} ${formatClock(lapse.ms)}` : shore.tideMark}
            {!lapse.active && ms ? ` · ${formatClock(ms)}` : ""}
          </p>
        </div>
      </div>
      <figcaption className="mono mt-3 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => (lapse.active ? stopLapse() : playLapse())}
          aria-pressed={lapse.active}
          className="lapse-btn flex items-center gap-2 rounded-full px-3 py-1.5"
          data-cursor={lapse.active ? "Stop" : "Play"}
        >
          <span className="lapse-icon" aria-hidden="true" />
          {lapse.active ? shore.lapseStop : shore.lapse}
        </button>
        <span className="opacity-70">
          {sky ? `${rising ? shore.rising : shore.falling} · ${Math.round(h * 100)}%` : "—"}
        </span>
      </figcaption>
    </figure>
  );
}
