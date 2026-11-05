"use client";

import { useEffect, useRef } from "react";
import { abyss } from "@/content/copy";
import { depth } from "@/lib/depth";
import { env, initEnv } from "@/lib/env";
import { clamp } from "@/lib/math";
import { tickWhileVisible } from "@/lib/ticker";

const SUMMIT = 8849;
const FULL = abyss.measure.full;
const fmt = new Intl.NumberFormat("en-US");

type Tape = {
  el: HTMLElement;
  line: HTMLElement;
  end: HTMLElement;
  label: HTMLElement;
  value: HTMLElement;
  len: number;
  /** The label's centre stays between these (px from the summit), clear of the summit and floor marks. */
  lo: number;
  hi: number;
};

/** Clearance for the label from the summit and from the floor, per tape kind (phones carry chips there). */
const CLEAR = { wide: [8, 8], vertical: [34, 64] } as const;

/**
 * Pays out the dimension line under Everest's summit (Plate's [data-measure]
 * tapes). The summit and the floor sit at their true depths and the gauge
 * reads mid-screen, so the tape's end follows the middle of the screen and
 * its label reads how far below the summit you are: 2,086 m at the bottom.
 * Lengths come from a ResizeObserver; per frame it only compares a number,
 * and writes transforms and one text node when that number changes.
 */
export function Measure() {
  const probe = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    initEnv();
    const section = probe.current?.closest("section");
    if (!section) return;
    const tapes: Tape[] = [];
    section.querySelectorAll<HTMLElement>("[data-measure]").forEach((el) => {
      const line = el.querySelector<HTMLElement>("[data-measure-line]");
      const end = el.querySelector<HTMLElement>("[data-measure-end]");
      const label = el.querySelector<HTMLElement>("[data-measure-label]");
      const value = el.querySelector<HTMLElement>("[data-measure-value]");
      if (line && end && label && value) tapes.push({ el, line, end, label, value, len: 0, lo: 0, hi: 0 });
    });
    if (!tapes.length) return;

    let last = -1;
    const ro = new ResizeObserver(() => {
      for (const t of tapes) {
        const [top, bottom] = CLEAR[t.el.hasAttribute("data-vertical") ? "vertical" : "wide"];
        const half = t.label.offsetHeight / 2;
        t.len = t.el.clientHeight;
        t.lo = half + top;
        t.hi = Math.max(t.lo, t.len - half - bottom);
      }
      last = -1;
    });
    tapes.forEach((t) => {
      ro.observe(t.el);
      ro.observe(t.label);
    });

    const stop = tickWhileVisible(section, () => {
      const v = env.reduced ? FULL : Math.round(clamp(depth.metres - SUMMIT, 0, FULL));
      if (v === last) return;
      last = v;
      const f = v / FULL;
      const text = `${fmt.format(v)} m`;
      for (const t of tapes) {
        t.line.style.transform = `scaleY(${f.toFixed(4)})`;
        t.end.style.transform = `translate3d(0, ${(f * t.len).toFixed(1)}px, 0)`;
        t.end.style.opacity = v > 0 ? "" : "0";
        const mid = Math.min(t.hi, Math.max(t.lo, (f * t.len) / 2));
        t.label.style.transform = `translate3d(0, ${mid.toFixed(1)}px, 0)`;
        t.label.toggleAttribute("data-on", v > 0);
        t.value.textContent = text;
      }
    });

    return () => {
      stop();
      ro.disconnect();
    };
  }, []);

  return <span ref={probe} hidden />;
}
