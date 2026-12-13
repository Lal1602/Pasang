"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { triggerWindAudio } from "@/lib/audio";
import { env, initEnv } from "@/lib/env";
import { onIntro } from "@/lib/intro";
import { clamp } from "@/lib/math";
import { oceanState } from "@/lib/ocean-state";
import {
  animateSkyToHour,
  animateSkyToNow,
  cancelSkyTween,
  formatClock,
  getSkyOffset,
  setSkyOffset,
  useSky,
} from "@/lib/sky-store";
import { addTick } from "@/lib/ticker";

const CX = 500;
const CY = 325;
const RX = 385;
const RY = 258;
const RX_INNER = 352;
const RY_INNER = 232;
// Ramanujan ellipse half-perimeter approximation for smooth GSAP stroke-dashoffset draw.
const ARC_LEN = Math.PI * (1.5 * (RX + RY) - Math.sqrt(RX * RY)) * 0.52;
const MIN_MS = 60_000;
const DAY_MIN = 1440;

const TICKS: { deg: number; label?: string; major?: boolean }[] = [
  { deg: 0, label: "0° E", major: true },
  { deg: 15 },
  { deg: 30, label: "30°", major: true },
  { deg: 45 },
  { deg: 60, label: "60°", major: true },
  { deg: 75 },
  { deg: 90, label: "90° ZENITH", major: true },
  { deg: 105 },
  { deg: 120, label: "60°", major: true },
  { deg: 135 },
  { deg: 150, label: "30°", major: true },
  { deg: 165 },
  { deg: 180, label: "0° W", major: true },
];

/** Point on the upper elliptical dome: u = 0 (left / 0° E) → 0.5 (top / zenith) → 1 (right / 0° W). */
function arcPoint(u: number, rx = RX, ry = RY) {
  const theta = Math.PI * (1 - clamp(u, 0, 1));
  return {
    x: CX + Math.cos(theta) * rx,
    y: CY - Math.sin(theta) * ry,
  };
}

/**
 * Map a 24h local hour onto the dome arc:
 *  - Daytime (06:00 → 18:00): solar arc across 0° E → 90° Zenith → 0° W.
 *  - Nighttime (18:00 → 06:00): nocturnal lunar watch across 0° E → Zenith → 0° W.
 */
function hourToArcU(hours: number) {
  const h = ((hours % 24) + 24) % 24;
  if (h >= 6 && h <= 18) return (h - 6) / 12;
  const nightElapsed = h > 18 ? h - 18 : h + 6;
  return clamp(nightElapsed / 12, 0, 1);
}

/**
 * Celestial-tidal astrolabe arching behind the Pasang wordmark.
 * Drag the orb along the dome to scrub across the full 24-hour sky & tide,
 * or click anywhere along the arc to glide smoothly to that solar/lunar elevation.
 */
export function CelestialAstrolabe() {
  const sky = useSky();
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const mainArcRef = useRef<SVGPathElement>(null);
  const innerArcRef = useRef<SVGPathElement>(null);
  const meridianRef = useRef<SVGLineElement>(null);
  const detailsRef = useRef<SVGGElement>(null);
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef({
    active: false,
    startX: 0,
    startMin: 0,
    width: 1,
    moved: false,
  });

  const hours = sky?.hours ?? 12;
  const isDay = (sky?.sky.daylight ?? 1) > 0.45;
  const tide = sky?.tide.height ?? 0.5;
  const u = hourToArcU(hours);
  const orb = arcPoint(u, RX, RY);
  const clock = sky ? formatClock(sky.ms) : "--:--";
  const phaseTag = sky?.sky.phaseLabel ?? "Live";

  // Subtle background-plane parallax locked to shared oceanState parallax.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.75, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.75, ease: "power3.out" });
    return addTick(() => {
      if (env.reduced) return;
      xTo(-oceanState.parallaxX * 14);
      yTo(-oceanState.parallaxY * 8);
    });
  }, []);

  // GSAP entrance: the astrolabe arc draws itself smoothly as the preloader lifts.
  useEffect(() => {
    initEnv();
    const arc = mainArcRef.current;
    const inner = innerArcRef.current;
    const mer = meridianRef.current;
    const det = detailsRef.current;
    if (!arc || !inner || !mer || !det || env.reduced) return;

    let offIntro = () => {};
    const ctx = gsap.context(() => {
      gsap.set(arc, { strokeDasharray: ARC_LEN, strokeDashoffset: ARC_LEN, opacity: 0.2 });
      gsap.set(inner, { opacity: 0 });
      gsap.set(mer, { scaleY: 0, transformOrigin: "50% 0%", opacity: 0 });
      gsap.set(det, { opacity: 0 });

      offIntro = onIntro(() => {
        ctx.add(() => {
          gsap
            .timeline({ delay: 0.16 })
            .to(arc, { strokeDashoffset: 0, opacity: 1, duration: 1.55, ease: "expo.out" }, 0)
            .to(mer, { scaleY: 1, opacity: 1, duration: 1.15, ease: "expo.out" }, 0.25)
            .to(inner, { opacity: 1, duration: 1.1, ease: "power2.out" }, 0.35)
            .to(det, { opacity: 1, duration: 0.95, ease: "power2.out" }, 0.45);
        });
      });
    }, rootRef);

    return () => {
      offIntro();
      ctx.revert();
    };
  }, []);

  const onOrbDown = (e: RPointerEvent<SVGGElement>) => {
    e.stopPropagation();
    cancelSkyTween();
    const rect = svgRef.current?.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startMin: getSkyOffset() / MIN_MS,
      width: Math.max(rect?.width ?? 600, 260),
      moved: false,
    };
    setDragging(true);
  };

  const onOrbMove = (e: RPointerEvent<SVGGElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    e.stopPropagation();
    const dx = e.clientX - d.startX;
    if (Math.abs(dx) > 3) d.moved = true;
    // Full arc width corresponds to a full 18-hour sweep so any drag crosses dawn/noon/dusk/night easily.
    const deltaMin = (dx / d.width) * 1080;
    const nextMin = clamp(d.startMin + deltaMin, -DAY_MIN, DAY_MIN);
    setSkyOffset(nextMin * MIN_MS);
  };

  const onOrbUp = (e: RPointerEvent<SVGGElement>) => {
    if (!dragRef.current.active) return;
    e.stopPropagation();
    dragRef.current.active = false;
    setDragging(false);
    triggerWindAudio(0.32);
  };

  const onArcClick = (e: RPointerEvent<SVGPathElement>) => {
    e.stopPropagation();
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * 1000;
    const sy = ((e.clientY - rect.top) / rect.height) * 355;
    const angle = Math.atan2((CY - sy) / RY, (sx - CX) / RX); // π left → 0 right
    const clickedU = clamp(1 - angle / Math.PI, 0, 1);
    const targetHour = isDay ? 6 + clickedU * 12 : (18 + clickedU * 12) % 24;
    animateSkyToHour(targetHour, 1.15);
    triggerWindAudio(0.35);
  };

  const onOrbKey = (e: KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? 60 : 20;
    const cur = getSkyOffset() / MIN_MS;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = cur + step;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = cur - step;
    if (e.key === "Home" || e.key === "Escape") {
      e.preventDefault();
      animateSkyToNow(1.0);
      return;
    }
    if (next === null) return;
    e.preventDefault();
    cancelSkyTween();
    setSkyOffset(clamp(next, -DAY_MIN, DAY_MIN) * MIN_MS);
  };

  const mainArcD = `M ${CX - RX} ${CY} A ${RX} ${RY} 0 0 1 ${CX + RX} ${CY}`;
  const innerArcD = `M ${CX - RX_INNER} ${CY} A ${RX_INNER} ${RY_INNER} 0 0 1 ${CX + RX_INNER} ${CY}`;
  const orbFill = isDay ? "#F4B95E" : "#DDE8F8";
  const orbHalo = isDay ? "rgba(244, 185, 94, 0.45)" : "rgba(182, 212, 250, 0.45)";
  const tideMarkY = CY - 24 - tide * 50;

  return (
    <div
      ref={rootRef}
      className="pointer-events-none absolute inset-x-0 bottom-[37%] z-[2] flex justify-center px-2 select-none"
      aria-label="Celestial astrolabe horizon arc"
    >
      <svg
        ref={svgRef}
        viewBox="0 0 1000 355"
        className="w-[min(94vw,64rem,112svh)] max-w-none overflow-visible text-[var(--sky-ink)]"
      >
        <defs>
          <linearGradient id="astrolabe-stroke" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.14" />
            <stop offset="22%" stopColor="currentColor" stopOpacity="0.46" />
            <stop offset="50%" stopColor="currentColor" stopOpacity="0.62" />
            <stop offset="78%" stopColor="currentColor" stopOpacity="0.46" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.14" />
          </linearGradient>
          <radialGradient id="astrolabe-orb-glow">
            <stop offset="0%" stopColor={orbFill} stopOpacity="0.9" />
            <stop offset="45%" stopColor={orbHalo} stopOpacity="0.4" />
            <stop offset="100%" stopColor={orbHalo} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle inner tidal range hairline arc */}
        <path
          ref={innerArcRef}
          d={innerArcD}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.11"
          strokeWidth="0.9"
          strokeDasharray="2 7"
        />

        {/* Vertical meridian plumb hairline from 90° Zenith toward the sea */}
        <line
          ref={meridianRef}
          x1={CX}
          y1={CY - RY}
          x2={CX}
          y2={CY + 14}
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeDasharray="2 5"
        />

        {/* Primary celestial dome arc */}
        <path
          ref={mainArcRef}
          d={mainArcD}
          fill="none"
          stroke="url(#astrolabe-stroke)"
          strokeWidth="1.15"
        />

        {/* Invisible wide clickable hit-track along the arc */}
        <path
          d={mainArcD}
          fill="none"
          stroke="transparent"
          strokeWidth="26"
          className="pointer-events-auto cursor-pointer"
          data-cursor="Glide"
          data-astrolabe-handle=""
          onPointerDown={onArcClick}
        />

        {/* Degree ticks, labels & live tide meridian notch */}
        <g ref={detailsRef}>
          {TICKS.map((tk) => {
            const tu = tk.deg / 180;
            const tLen = tk.major ? 6 : 3.5;
            const p0 = arcPoint(tu, RX - tLen, RY - tLen);
            const p1 = arcPoint(tu, RX + tLen, RY + tLen);
            const lbl = arcPoint(tu, RX + 22, RY + 20);
            return (
              <g key={tk.deg}>
                <line
                  x1={p0.x.toFixed(1)}
                  y1={p0.y.toFixed(1)}
                  x2={p1.x.toFixed(1)}
                  y2={p1.y.toFixed(1)}
                  stroke="currentColor"
                  strokeOpacity={tk.major ? 0.56 : 0.24}
                  strokeWidth={tk.major ? 1.15 : 0.85}
                />
                {tk.label && (
                  <text
                    x={lbl.x.toFixed(1)}
                    y={(lbl.y + (tk.deg === 90 ? -2 : 3)).toFixed(1)}
                    textAnchor={tk.deg === 0 ? "end" : tk.deg === 180 ? "start" : "middle"}
                    fill="currentColor"
                    opacity="0.58"
                    fontSize="9.5"
                    letterSpacing="1.6"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {tk.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Subtle meridian live-tide index notch */}
          <g transform={`translate(${CX} ${tideMarkY.toFixed(1)})`} opacity="0.45">
            <line x1="-6" y1="0" x2="6" y2="0" stroke="currentColor" strokeWidth="1" />
            <circle r="2" fill="currentColor" />
          </g>

          {/* Interactive Draggable Celestial Orb with precision crosshair reticle */}
          <g
            transform={`translate(${orb.x.toFixed(2)} ${orb.y.toFixed(2)})`}
            className="pointer-events-auto cursor-grab active:cursor-grabbing"
            role="slider"
            tabIndex={0}
            aria-label="Drag celestial orb across the dome to scrub time of day and tide"
            aria-valuemin={0}
            aria-valuemax={DAY_MIN - 1}
            aria-valuenow={Math.round(hours * 60) % DAY_MIN}
            aria-valuetext={`${clock} · ${phaseTag}`}
            data-cursor="Scrub"
            data-astrolabe-handle=""
            onPointerDown={onOrbDown}
            onPointerMove={onOrbMove}
            onPointerUp={onOrbUp}
            onPointerCancel={onOrbUp}
            onDoubleClick={(e) => {
              e.stopPropagation();
              animateSkyToNow(1.1);
            }}
            onKeyDown={onOrbKey}
          >
            {/* Large touch/pointer hit target */}
            <circle r="28" fill="transparent" />
            {/* Soft atmospheric orb halo */}
            <circle r={dragging ? 26 : 20} fill="url(#astrolabe-orb-glow)" />
            {/* Precision astrolabe reticle crosshairs */}
            <line x1="-15" y1="0" x2="-8" y2="0" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1" />
            <line x1="8" y1="0" x2="15" y2="0" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1" />
            <line x1="0" y1="-15" x2="0" y2="-8" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1" />
            <line x1="0" y1="8" x2="0" y2="15" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1" />
            <circle r="11" fill="none" stroke="currentColor" strokeOpacity={dragging ? 0.85 : 0.45} strokeWidth="1" />
            {/* Luminous celestial core */}
            <circle r={dragging ? 6 : 5} fill={orbFill} stroke="currentColor" strokeWidth="1.2" />

            {/* Live scrub pill displayed while actively dragging the orb */}
            {dragging && (
              <g transform="translate(0 -28)">
                <rect
                  x="-54"
                  y="-12"
                  width="108"
                  height="22"
                  rx="11"
                  fill="rgba(7, 17, 29, 0.82)"
                  stroke="rgba(247, 241, 232, 0.35)"
                  strokeWidth="0.9"
                />
                <text
                  x="0"
                  y="2.5"
                  textAnchor="middle"
                  fill="#F7F1E8"
                  fontSize="9"
                  letterSpacing="1.2"
                  style={{ fontFamily: "var(--font-mono)", textTransform: "uppercase" }}
                >
                  {clock} · {isDay ? "DAY" : "NIGHT"}
                </text>
              </g>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
}
