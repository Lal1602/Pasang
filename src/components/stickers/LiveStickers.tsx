"use client";

import { litPath } from "@/lib/moon";
import { formatClock, useSky } from "@/lib/sky-store";
import { C, Die } from "./shapes";

/** The moon as it actually is tonight — crisp almanac emblem matching the series. */
export function MoonSticker() {
  const sky = useSky();
  const phase = sky?.moon.phase ?? 0.18;
  return (
    <Die shape={<circle cx="60" cy="60" r="44" />} width={7.5}>
      <circle cx="60" cy="60" r="40" fill="#0B1928" />
      <circle cx="60" cy="60" r="39.2" fill="none" stroke="rgba(247,241,232,0.18)" strokeWidth="1" />
      <g transform="translate(60 60)">
        <path d={litPath(phase, 39.5)} fill="#F2E9D8" />
      </g>
      <g fill={C.ink} opacity=".09">
        <circle cx="48" cy="46" r="5.5" />
        <circle cx="72" cy="70" r="7.5" />
        <circle cx="70" cy="40" r="3.8" />
      </g>
    </Die>
  );
}

/** A torn-off tide-table ticket with live numbers. */
export function TideTicket() {
  const sky = useSky();
  const turn = sky ? formatClock(sky.tide.nextTurn) : "--:--";
  const kind = sky ? (sky.tide.nextTurnIsHigh ? "High" : "Low") : "High";
  const moon = sky ? `${Math.round(sky.moon.illumination * 100)}%` : "--%";
  const shape = (
    <path d="M6 6 H174 V38 a8 8 0 0 0 0 16 V86 H6 V54 a8 8 0 0 0 0 -16 Z" />
  );
  return (
    <Die viewBox="0 0 180 92" shape={shape} width={8}>
      <path d="M6 6 H174 V38 a8 8 0 0 0 0 16 V86 H6 V54 a8 8 0 0 0 0 -16 Z" fill={C.shell} />
      <path d="M132 14 V78" stroke={C.ink} strokeWidth="1.2" strokeDasharray="3 4" opacity=".45" />
      <g fill={C.ink}>
        <text x="20" y="27" fontSize="7.5" letterSpacing="1.4" opacity=".6" style={{ fontFamily: "var(--font-mono)" }}>
          TIDE TABLE
        </text>
        <text x="20" y="50" fontSize="11" letterSpacing="0.6" opacity=".75" style={{ fontFamily: "var(--font-mono)" }}>
          {kind.toUpperCase()} ≈
        </text>
        <text x="20" y="74" fontSize="23" style={{ fontFamily: "var(--font-display)" }} fontStyle="italic">
          {turn}
        </text>
        <text x="153" y="38" fontSize="7" letterSpacing="1.2" opacity=".6" textAnchor="middle" style={{ fontFamily: "var(--font-mono)" }}>
          MOON
        </text>
        <text x="153" y="62" fontSize="16" textAnchor="middle" style={{ fontFamily: "var(--font-display)" }}>
          {moon}
        </text>
      </g>
    </Die>
  );
}
