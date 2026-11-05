"use client";

import { gsap } from "gsap";
import { useRef, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { formatClock, getSky, getSkyOffset, setSkyOffset, useSky } from "@/lib/sky-store";

const MIN = 60_000;
const DAY_MIN = 1440;
const R = 46;

/**
 * Drag the sun (or moon) around the 24-hour ring to see the sea at another
 * hour. Let go and it springs back to now. Arrow keys work too.
 */
export function TimeDial() {
  const sky = useSky();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef({ active: false, lastAngle: 0, minutes: 0 });
  const back = useRef<gsap.core.Tween | null>(null);

  const hours = sky?.hours ?? 12;
  const angle = (hours / 24) * Math.PI * 2;
  const hx = 60 + Math.sin(angle) * R;
  const hy = 60 - Math.cos(angle) * R;
  const isDay = (sky?.sky.daylight ?? 1) > 0.5;
  const offsetH = Math.round((sky?.offsetMs ?? 0) / 3_600_000);
  const offsetLabel = offsetH === 0 ? "now" : `${offsetH > 0 ? "+" : "−"}${Math.abs(offsetH)} h`;

  const springBack = () => {
    back.current?.kill();
    const proxy = { v: getSkyOffset() };
    back.current = gsap.to(proxy, {
      v: 0,
      duration: 1.6,
      ease: "power3.inOut",
      delay: 0.6,
      onUpdate: () => setSkyOffset(proxy.v),
    });
  };

  const angleAt = (e: RPointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    return Math.atan2(x, -y);
  };

  const onDown = (e: RPointerEvent<SVGSVGElement>) => {
    back.current?.kill();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { active: true, lastAngle: angleAt(e), minutes: getSkyOffset() / MIN };
  };

  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d.active) return;
    const a = angleAt(e);
    let delta = a - d.lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    d.lastAngle = a;
    d.minutes = Math.max(-DAY_MIN, Math.min(DAY_MIN, d.minutes + (delta / (Math.PI * 2)) * DAY_MIN));
    setSkyOffset(d.minutes * MIN);
  };

  const onUp = () => {
    if (!drag.current.active) return;
    drag.current.active = false;
    springBack();
  };

  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 60 : 15;
    const now = getSkyOffset() / MIN;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = now + step;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = now - step;
    if (e.key === "PageUp") next = now + 180;
    if (e.key === "PageDown") next = now - 180;
    if (e.key === "Home" || e.key === "Escape") next = 0;
    if (next === null) return;
    e.preventDefault();
    back.current?.kill();
    setSkyOffset(Math.max(-DAY_MIN, Math.min(DAY_MIN, next)) * MIN);
  };

  const clock = sky ? formatClock(sky.ms) : "--:--";
  const valueNow = Math.round(hours * 60) % DAY_MIN;

  return (
    <div className="flex items-center gap-4">
      <svg
        ref={svg}
        viewBox="0 0 120 120"
        className="size-[6.5rem] shrink-0 touch-none select-none md:size-[7.5rem]"
        role="slider"
        tabIndex={0}
        aria-label="Time of day. Drag or use arrow keys to see the sea at another hour; Home returns to now."
        aria-valuemin={0}
        aria-valuemax={DAY_MIN - 1}
        aria-valuenow={valueNow}
        aria-valuetext={`${clock}${offsetH ? `, ${offsetLabel} from now` : ", now"}`}
        data-cursor="Turn"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
        onBlur={() => getSky().offsetMs && springBack()}
      >
        <circle cx="60" cy="60" r={R} fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="1" />
        {/* daylight arc, 06:00 → 18:00 */}
        <path d={`M${60 + R} 60 A${R} ${R} 0 0 1 ${60 - R} 60`} fill="none" stroke="var(--color-sun)" strokeOpacity=".55" strokeWidth="3" />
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
              strokeOpacity={long ? 0.7 : 0.3}
              strokeWidth={long ? 1.4 : 1}
            />
          );
        })}
        <g fill="currentColor" fontSize="7" style={{ fontFamily: "var(--font-mono)" }} opacity=".6" textAnchor="middle">
          <text x="60" y="26">00</text>
          <text x="91" y="62.5">06</text>
          <text x="60" y="99">12</text>
          <text x="29" y="62.5">18</text>
        </g>
        <text x="60" y="58" textAnchor="middle" fontSize="15" fill="currentColor" style={{ fontFamily: "var(--font-display)" }}>
          {clock}
        </text>
        <text x="60" y="71" textAnchor="middle" fontSize="6.5" letterSpacing="1" fill="currentColor" opacity=".6" style={{ fontFamily: "var(--font-mono)", textTransform: "uppercase" }}>
          {offsetLabel}
        </text>
        <g transform={`translate(${hx.toFixed(2)} ${hy.toFixed(2)})`}>
          <circle r="11" fill="transparent" />
          <circle r="7.5" fill={isDay ? "var(--color-sun)" : "#EFE5D2"} stroke="var(--color-shell)" strokeWidth="2.5" />
        </g>
      </svg>
      <p className="mono max-w-[11rem] opacity-70">
        Turn the dial
        <br />
        to change the hour
      </p>
    </div>
  );
}
