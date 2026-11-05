"use client";

import { useRef } from "react";
import { abyss } from "@/content/copy";
import { atmospheresAt, depth } from "@/lib/depth";
import { clamp } from "@/lib/math";
import { useTick } from "@/lib/ticker";

const fmt = new Intl.NumberFormat("en-US");
const p = abyss.pressure;
/** 1 atm = 1.0332 kgf/cm². */
const KG_PER_ATM = 1.0332;
/** The numeral thickens and closes up as the water above it gets heavier, in this many steps. */
const STEPS = 32;
const WEIGHT: readonly [number, number] = [220, 520];
const TRACK: readonly [number, number] = [-0.02, -0.07];

const style = (s: number) => {
  const t = s / STEPS;
  return {
    fontWeight: Math.round(WEIGHT[0] + (WEIGHT[1] - WEIGHT[0]) * t),
    letterSpacing: `${(TRACK[0] + (TRACK[1] - TRACK[0]) * t).toFixed(4)}em`,
  };
};

/**
 * The pressure instrument: atmospheres as the hero (the gauge already shows
 * depth), the same load in kilograms per square centimetre, and a numeral
 * that gets heavier and tighter as you sink. Text writes only on change.
 */
export function Pressure() {
  const host = useRef<HTMLDivElement>(null);
  const at = useRef<HTMLSpanElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const kg = useRef<HTMLSpanElement>(null);
  const last = useRef({ m: -1, a: -1, k: -1, s: -1 });

  useTick(() => {
    const m = Math.round(clamp(depth.metres, 4000, 10935));
    const atm = atmospheresAt(m);
    const a = Math.round(atm);
    const k = Math.round(atm * KG_PER_ATM);
    const s = Math.round(((m - 4000) / 6935) * STEPS);
    const l = last.current;
    if (m !== l.m && at.current) {
      l.m = m;
      at.current.textContent = fmt.format(m);
    }
    if (a !== l.a && num.current) {
      l.a = a;
      num.current.textContent = fmt.format(a);
    }
    if (k !== l.k && kg.current) {
      l.k = k;
      kg.current.textContent = fmt.format(k);
    }
    if (s !== l.s && num.current) {
      l.s = s;
      const st = style(s);
      num.current.style.fontWeight = String(st.fontWeight);
      num.current.style.letterSpacing = st.letterSpacing;
    }
  }, host);

  return (
    <div ref={host} className="abyss-gauge flex flex-col">
      <p className="mono flex flex-wrap items-center gap-x-3 opacity-75">
        <span>{p.label}</span>
        <span className="inline-block h-px w-6 bg-current opacity-50" />
        <span>
          {p.at} <span ref={at} className="tabular-nums">4,000</span> m
        </span>
      </p>
      <p className="abyss-numeral display mt-4 tabular-nums">
        <span ref={num} style={style(0)}>
          399
        </span>
        <span className="abyss-unit display-italic">{p.unit}</span>
      </p>
      <p className="display display-italic mt-5 text-[clamp(1.15rem,0.95rem+0.7vw,1.6rem)] leading-[1.15] opacity-90">
        <span ref={kg} className="tabular-nums">
          412
        </span>{" "}
        {p.kg}
      </p>
      <p className="mt-6 max-w-[23rem] border-t border-current/20 pt-3 text-[0.85rem] leading-snug opacity-65">{p.bottom}</p>
    </div>
  );
}
