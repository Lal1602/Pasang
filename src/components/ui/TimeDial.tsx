"use client";

import { useRef, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import {
  animateSkyToNow,
  cancelSkyTween,
  formatClock,
  getSkyOffset,
  setSkyOffset,
  useSky,
} from "@/lib/sky-store";

const MIN = 60_000;
const DAY_MIN = 1440;
const R = 46;

/**
 * Drag the sun (or moon) around the 24-hour ring to explore the sea at another
 * hour. Stays locked at your chosen time — synced with the celestial astrolabe
 * and daypart presets. Click the centre (or press Home/Esc) to return to now.
 */
export function TimeDial() {
  const sky = useSky();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef({ active: false, lastAngle: 0, minutes: 0, moved: false });

  const hours = sky?.hours ?? 12;
  const angle = (hours / 24) * Math.PI * 2;
  const hx = 60 + Math.sin(angle) * R;
  const hy = 60 - Math.cos(angle) * R;
  const isDay = (sky?.sky.daylight ?? 1) > 0.5;
  const offsetH = Math.round((sky?.offsetMs ?? 0) / 3_600_000);
  const isOffset = Math.abs(sky?.offsetMs ?? 0) > 60_000;
  const offsetLabel = !isOffset ? "live" : `${offsetH >= 0 ? "+" : "−"}${Math.max(1, Math.abs(offsetH))} h`;

  const angleAt = (e: RPointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    return Math.atan2(x, -y);
  };

  const onDown = (e: RPointerEvent<SVGSVGElement>) => {
    e.stopPropagation();
    cancelSkyTween();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { active: true, lastAngle: angleAt(e), minutes: getSkyOffset() / MIN, moved: false };
  };

  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d.active) return;
    e.stopPropagation();
    const a = angleAt(e);
    let delta = a - d.lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    if (Math.abs(delta) > 0.015) d.moved = true;
    d.lastAngle = a;
    d.minutes = Math.max(-DAY_MIN, Math.min(DAY_MIN, d.minutes + (delta / (Math.PI * 2)) * DAY_MIN));
    setSkyOffset(d.minutes * MIN);
  };

  const onUp = (e: RPointerEvent<SVGSVGElement>) => {
    if (!drag.current.active) return;
    e.stopPropagation();
    const wasMoved = drag.current.moved;
    drag.current.active = false;
    // Tap centre without dragging when offset is active → return smoothly to live time.
    if (!wasMoved && isOffset) {
      const r = svg.current?.getBoundingClientRect();
      if (r) {
        const dist = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        if (dist < r.width * 0.27) animateSkyToNow(1.1);
      }
    }
  };

  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 60 : 15;
    const now = getSkyOffset() / MIN;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = now + step;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = now - step;
    if (e.key === "PageUp") next = now + 180;
    if (e.key === "PageDown") next = now - 180;
    if (e.key === "Home" || e.key === "Escape") {
      e.preventDefault();
      animateSkyToNow(1.1);
      return;
    }
    if (next === null) return;
    e.preventDefault();
    cancelSkyTween();
    setSkyOffset(Math.max(-DAY_MIN, Math.min(DAY_MIN, next)) * MIN);
  };

  const clock = sky ? formatClock(sky.ms) : "--:--";
  const valueNow = Math.round(hours * 60) % DAY_MIN;

  return (
    <div className="flex items-center gap-4">
      <svg
        ref={svg}
        viewBox="0 0 120 120"
        className="size-[6.2rem] shrink-0 touch-none select-none md:size-[7.2rem]"
        role="slider"
        tabIndex={0}
        aria-label="Time of day dial. Drag or use arrow keys to explore the sea at another hour; press Home or tap center to return to now."
        aria-valuemin={0}
        aria-valuemax={DAY_MIN - 1}
        aria-valuenow={valueNow}
        aria-valuetext={`${clock}${isOffset ? `, ${offsetLabel} from now` : ", live"}`}
        data-cursor="Turn"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
      >
        <circle cx="60" cy="60" r={R} fill="none" stroke="currentColor" strokeOpacity=".28" strokeWidth="1" />
        {/* daylight arc, 06:00 → 18:00 */}
        <path d={`M${60 + R} 60 A${R} ${R} 0 0 1 ${60 - R} 60`} fill="none" stroke="var(--color-sun)" strokeOpacity=".6" strokeWidth="2.8" />
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          const long = i % 6 === 0;
          const r1 = R - (long ? 8 : 4);
          return (
            <line
              key={i}
              x1={(60 + Math.sin(a) * r1).toFixed(2)}
              y1={(60 - Math.cos(a) * r1).toFixed(2)}
              x2={(60 + Math.sin(a) * R).toFixed(2)}
              y2={(60 - Math.cos(a) * R).toFixed(2)}
              stroke="currentColor"
              strokeOpacity={long ? 0.72 : 0.3}
              strokeWidth={long ? 1.4 : 1}
            />
          );
        })}
        <g fill="currentColor" fontSize="7" style={{ fontFamily: "var(--font-mono)" }} opacity=".62" textAnchor="middle">
          <text x="60" y="26">00</text>
          <text x="91" y="62.5">06</text>
          <text x="60" y="99">12</text>
          <text x="29" y="62.5">18</text>
        </g>
        <text x="60" y="58" textAnchor="middle" fontSize="15" fill="currentColor" style={{ fontFamily: "var(--font-display)" }}>
          {clock}
        </text>
        <text
          x="60"
          y="71"
          textAnchor="middle"
          fontSize="6.5"
          letterSpacing="1"
          fill={isOffset ? "var(--color-sun)" : "currentColor"}
          opacity={isOffset ? ".95" : ".65"}
          style={{ fontFamily: "var(--font-mono)", textTransform: "uppercase" }}
        >
          {offsetLabel}
        </text>
        <g transform={`translate(${hx.toFixed(2)} ${hy.toFixed(2)})`}>
          <circle r="11" fill="transparent" />
          <circle r="7.2" fill={isDay ? "var(--color-sun)" : "#E7EEF8"} stroke="var(--color-shell)" strokeWidth="2.2" />
        </g>
      </svg>
      <p className="mono max-w-[10.5rem] opacity-75">
        Turn the dial
        <br />
        {isOffset ? "Tap centre for live" : "to change the hour"}
      </p>
    </div>
  );
}
