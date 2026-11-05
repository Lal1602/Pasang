"use client";

import { useEffect, useRef, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { pull } from "@/content/copy";
import { getSky } from "@/lib/sky-store";
import { useTick } from "@/lib/ticker";

const CX = 320;
const CY = 320;
const ORBIT = 236;
const EARTH = 74;
const SUN_ANGLE = Math.PI; // the sun is off to the left
const TAU = Math.PI * 2;

/** Ocean envelope: a lunar bulge plus a solar bulge about half as strong. */
function envelope(moonAngle: number) {
  let d = "";
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * TAU;
    const r = EARTH + 20 + 30 * Math.cos(2 * (a - moonAngle)) * 0.5 + 15 * Math.cos(2 * (a - SUN_ANGLE)) * 0.5 + 22;
    d += `${i ? "L" : "M"}${(CX + Math.cos(a) * r).toFixed(1)} ${(CY + Math.sin(a) * r).toFixed(1)}`;
  }
  return d + "Z";
}

/** Phase → where the moon sits relative to the sun (new moon = between us and the sun). */
const angleFromPhase = (phase: number) => SUN_ANGLE + phase * TAU;

function describe(moonAngle: number) {
  const align = Math.abs(Math.cos(moonAngle - SUN_ANGLE));
  const range = 1 + 0.6 * (align * align) - 0.3 * (1 - align * align);
  const state = align > 0.92 ? pull.spring : align < 0.38 ? pull.neap : pull.between;
  return { state, range };
}

/**
 * Drag the moon; the sea follows. Line it up with the sun for spring tides,
 * put it at right angles for neaps. Starts where the moon really is today.
 */
export function Orbit() {
  const svg = useRef<SVGSVGElement>(null);
  const moon = useRef<SVGGElement>(null);
  const sea = useRef<SVGPathElement>(null);
  const tonight = useRef<SVGGElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const range = useRef<HTMLSpanElement>(null);
  const sim = useRef({ angle: Math.PI * 1.3, vel: 0, dragging: false, last: 0, lastT: 0, dirty: true, state: "" });

  const apply = () => {
    const s = sim.current;
    const a = s.angle;
    const mx = CX + Math.cos(a) * ORBIT;
    const my = CY + Math.sin(a) * ORBIT;
    moon.current?.setAttribute("transform", `translate(${mx.toFixed(1)} ${my.toFixed(1)})`);
    sea.current?.setAttribute("d", envelope(a));
    const { state, range: r } = describe(a);
    if (range.current) range.current.textContent = `×${r.toFixed(2)}`;
    if (state !== s.state && label.current) {
      s.state = state;
      label.current.textContent = state;
    }
    svg.current?.setAttribute("aria-valuetext", `${state}, tidal range ×${r.toFixed(1)}`);
  };

  useEffect(() => {
    const s = sim.current;
    const real = angleFromPhase(getSky().moon.phase);
    s.angle = real;
    tonight.current?.setAttribute(
      "transform",
      `translate(${(CX + Math.cos(real) * (ORBIT + 58)).toFixed(1)} ${(CY + Math.sin(real) * (ORBIT + 58)).toFixed(1)})`,
    );
    apply();
  }, []);

  useTick((_, dt) => {
    const s = sim.current;
    if (s.dragging || Math.abs(s.vel) < 0.0005) return;
    s.angle += s.vel * dt;
    s.vel *= Math.pow(0.12, dt);
    apply();
  }, svg);

  const angleAt = (e: RPointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
  };

  const onDown = (e: RPointerEvent<SVGSVGElement>) => {
    const s = sim.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    s.dragging = true;
    s.vel = 0;
    s.last = angleAt(e);
    s.lastT = e.timeStamp;
  };

  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const s = sim.current;
    if (!s.dragging) return;
    const a = angleAt(e);
    let d = a - s.last;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    const dt = Math.max(1, e.timeStamp - s.lastT) / 1000;
    s.vel = s.vel * 0.6 + (d / dt) * 0.4;
    s.angle += d;
    s.last = a;
    s.lastT = e.timeStamp;
    apply();
  };

  const onUp = () => {
    const s = sim.current;
    s.dragging = false;
    s.vel = Math.max(-9, Math.min(9, s.vel));
  };

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 0.17 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -0.17 : 0;
    if (!step) return;
    e.preventDefault();
    sim.current.vel = 0;
    sim.current.angle += step;
    apply();
  };

  return (
    <figure className="relative flex flex-col items-center">
      <div className="relative w-full max-w-[40rem]">
      <svg
        ref={svg}
        viewBox="0 0 640 640"
        className="block w-full touch-none select-none"
        role="slider"
        tabIndex={0}
        aria-label="Moon position around the Earth. Drag, or use arrow keys."
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={0}
        data-cursor="Pull"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
      >
        {/* Sun, off-stage left */}
        <g>
          <circle cx="-40" cy={CY} r="120" fill="var(--color-sun)" />
          <g stroke="var(--color-sun)" strokeWidth="3" strokeLinecap="round" opacity=".7">
            <path d="M96 200 L118 186" />
            <path d="M104 320 H134" />
            <path d="M96 440 L118 454" />
          </g>
          <text x="22" y="320" dy=".35em" className="mono" fontSize="13" fill="var(--color-ink)" style={{ fontFamily: "var(--font-mono)" }}>
            SUN
          </text>
        </g>
        <g stroke="var(--color-ink)" strokeOpacity=".14" strokeDasharray="2 7" fill="none">
          <circle cx={CX} cy={CY} r={ORBIT} />
          <path d={`M150 ${CY} H${CX - EARTH - 50}`} />
        </g>
        <path ref={sea} fill="var(--color-seaglass)" fillOpacity=".75" stroke="var(--color-shallow)" strokeWidth="1.5" />
        <g>
          <circle cx={CX} cy={CY} r={EARTH} fill="var(--color-shallow)" />
          <circle cx={CX} cy={CY} r={EARTH} fill="none" stroke="var(--color-shell)" strokeWidth="3" />
        </g>
        <g ref={tonight} opacity=".7">
          <circle r="4" fill="var(--color-coral)" />
          <text y="4" dy="-14" textAnchor="middle" fontSize="11" fill="var(--color-ink)" style={{ fontFamily: "var(--font-mono)" }}>
            TODAY
          </text>
        </g>
        <g ref={moon} className="orbit-moon">
          <circle r="40" fill="transparent" />
          <circle r="31" fill="var(--color-shell)" />
          <circle r="24" fill="var(--color-deep)" />
          {/* Seen from above, the sunlit half always faces the sun. */}
          <path d="M0 -24 A24 24 0 0 0 0 24 Z" fill="#EFE5D2" />
        </g>
      </svg>
      {/* Continents turn on their own composited layer (see BadgeSticker). */}
      <svg
        viewBox={`${CX - EARTH} ${CY - EARTH} ${EARTH * 2} ${EARTH * 2}`}
        className="spin-slow pointer-events-none absolute"
        style={{
          left: `${((CX - EARTH) / 640) * 100}%`,
          top: `${((CY - EARTH) / 640) * 100}%`,
          width: `${((EARTH * 2) / 640) * 100}%`,
          height: `${((EARTH * 2) / 640) * 100}%`,
          animationDuration: "60s",
        }}
        aria-hidden="true"
      >
        <g fill="var(--color-sand)">
          <path d="M282 270 q22 -18 44 -6 q16 10 6 26 q-12 16 -34 12 q-26 -6 -16 -32Z" />
          <path d="M330 340 q20 -6 26 12 q4 18 -14 24 q-16 4 -20 -12 q-2 -16 8 -24Z" />
          <path d="M270 352 q10 -4 14 6 q2 10 -8 12 q-10 0 -6 -18Z" />
        </g>
      </svg>
      </div>
      <figcaption className="mt-2 flex w-full max-w-[40rem] items-end justify-between gap-6 border-t border-current/20 pt-4">
        <div>
          <p className="mono opacity-70">{pull.hint}</p>
          <p ref={label} className="display mt-1 text-[clamp(1.6rem,1.2rem+1.6vw,2.6rem)] leading-none" aria-live="polite">
            {pull.between}
          </p>
        </div>
        <p className="text-right">
          <span className="mono block opacity-70">Tidal range</span>
          <span ref={range} className="display text-[clamp(1.6rem,1.2rem+1.6vw,2.6rem)] leading-none tabular-nums">
            ×1.00
          </span>
        </p>
      </figcaption>
    </figure>
  );
}
