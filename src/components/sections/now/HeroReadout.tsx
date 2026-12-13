"use client";

import { formatClock, useSky } from "@/lib/sky-store";

function zoneName() {
  try {
    const part = new Intl.DateTimeFormat("en", { timeZoneName: "short" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName");
    return part?.value ?? "";
  } catch {
    return "";
  }
}

/** The almanac line under the horizon: your time, your moon, your tide. */
export function HeroReadout() {
  const sky = useSky();
  const rows = [
    { k: "Local time", v: sky ? `${formatClock(sky.ms)} ${zoneName()}` : "--:--" },
    {
      k: "Moon",
      v: sky ? `${Math.round(sky.moon.illumination * 100)}% · ${sky.moon.name}` : "—",
    },
    {
      k: "Tide",
      v: sky ? `${sky.tide.rising ? "Rising" : "Falling"} · ${Math.round(sky.tide.height * 100)}% of range` : "—",
    },
    {
      k: sky?.tide.nextTurnIsHigh === false ? "Next low" : "Next high",
      v: sky ? `≈ ${formatClock(sky.tide.nextTurn)}` : "—",
    },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 sm:gap-x-8" aria-live="polite">
      {rows.map((r) => (
        <div key={r.k} className="flex flex-col gap-1">
          <dt className="mono opacity-70">{r.k}</dt>
          <dd className="display text-[clamp(1.05rem,0.9rem+0.6vw,1.45rem)] leading-tight tabular-nums">{r.v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** "Thursday, 30 October" in the visitor's locale order. */
export function HeroDate() {
  const sky = useSky();
  if (!sky) return <span>Today</span>;
  return (
    <span>
      {new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(sky.ms)}
    </span>
  );
}

/** Precision astronomical & tidal sub-line under the issue number (matches the Almanac series). */
export function HeroAstroLine() {
  const sky = useSky();
  if (!sky) return <span className="opacity-60">SUN --° · COMPUTING SEA</span>;
  const deg = sky.sky.sunDeg;
  const sign = deg >= 0 ? "+" : "−";
  const tideDir = sky.tide.rising ? "RISING TIDE" : "EBBING TIDE";
  return (
    <span className="tabular-nums">
      SUN {sign}
      {Math.abs(deg).toFixed(1)}° · {sky.sky.phaseLabel.toUpperCase()} · {tideDir}
    </span>
  );
}
