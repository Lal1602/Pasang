"use client";

import { triggerWindAudio } from "@/lib/audio";
import { animateSkyToHour, animateSkyToNow, useSky } from "@/lib/sky-store";

const PRESETS = [
  { id: "dawn", label: "Dawn", hour: 5.95, match: (h: number) => h >= 4.9 && h < 7.5 },
  { id: "noon", label: "Noon", hour: 12.2, match: (h: number) => h >= 7.5 && h < 16.7 },
  { id: "dusk", label: "Dusk", hour: 17.85, match: (h: number) => h >= 16.7 && h < 19.15 },
  { id: "night", label: "Night", hour: 21.3, match: (h: number) => h >= 19.15 || h < 4.9 },
] as const;

/**
 * Architectural editorial daypart controls harmonized with the Almanac series.
 * Selecting a preset smoothly animates the sky, clouds, moonpath and tide.
 */
export function HeroTimePresets() {
  const sky = useSky();
  const hours = sky?.hours ?? 12;
  const isOffset = Math.abs(sky?.offsetMs ?? 0) > 60_000;

  return (
    <div
      className="mt-4 flex flex-wrap items-center gap-1.5"
      role="group"
      aria-label="Time of day presets"
    >
      {PRESETS.map((p) => {
        const active = sky ? p.match(hours) : false;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              animateSkyToHour(p.hour, 1.35);
              triggerWindAudio(0.42);
            }}
            aria-pressed={active}
            data-cursor={p.label}
            className={`hero-preset mono h-8 px-3 transition-colors duration-300 ${
              active ? "is-active" : ""
            }`}
          >
            {p.label}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => {
          animateSkyToNow(1.2);
          triggerWindAudio(0.32);
        }}
        data-cursor="Live"
        className={`hero-preset hero-preset-live mono h-8 px-3.5 transition-colors duration-300 ${
          isOffset ? "is-dirty" : ""
        }`}
      >
        Return to now
      </button>
    </div>
  );
}
