"use client";

import { clamp } from "./math";
import { surf } from "./surf";

/**
 * Scroll position → real depth in metres. Each zone section declares
 * `data-depth-from` / `data-depth-to` (and `data-zone`); depth is interpolated
 * linearly through the section that holds the middle of the viewport.
 */
type Stop = {
  el: HTMLElement;
  start: number;
  end: number;
  from: number;
  to: number;
  zone: string;
  en: string;
  /** The zone opens with a band of sea (see Surf) whose surface reads as "sea". */
  seaBand: boolean;
};

let stops: Stop[] = [];

export const depth = {
  metres: 0,
  zone: "Sekarang",
  en: "Now",
  /** Index of the current zone section, for anything that only cares about changes. */
  index: 0,
};

export function measureDepth() {
  const els = document.querySelectorAll<HTMLElement>("[data-depth-from]");
  stops = Array.from(els).map((el) => {
    const box = el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el;
    const rect = box.getBoundingClientRect();
    const start = rect.top + window.scrollY;
    return {
      el,
      start,
      end: start + rect.height,
      from: Number(el.dataset.depthFrom),
      to: Number(el.dataset.depthTo),
      zone: el.dataset.zone ?? "",
      en: el.dataset.zoneEn ?? "",
      seaBand: el.hasAttribute("data-sea-band"),
    };
  });
}

export function updateDepth(scrollY: number) {
  if (!stops.length) return depth;
  const probe = scrollY + window.innerHeight * 0.5;
  let i = stops.findIndex((s) => probe < s.end);
  if (i === -1) i = stops.length - 1;
  const s = stops[i];
  const t = clamp((probe - s.start) / Math.max(1, s.end - s.start));
  depth.metres = s.from + (s.to - s.from) * t;
  depth.zone = s.zone;
  depth.en = s.en;
  depth.index = i;
  return depth;
}

/** Each zone's id, document start and starting depth, in page order (after measureDepth). */
export const zoneStops = () =>
  stops.map((s) => ({ id: s.el.id, start: s.start, from: s.from, zone: s.zone }));

/** Index of the zone section under a viewport-relative y. */
export function stopIndexAt(scrollY: number, offset: number) {
  const y = scrollY + offset;
  const i = stops.findIndex((st) => y < st.end);
  return i === -1 ? stops.length - 1 : i;
}

/** `data-theme` ("light" | "dark") of the section under a viewport-relative y. */
export function surfaceAt(scrollY: number, offset = 56) {
  const s = stops[stopIndexAt(scrollY, offset)];
  if (s?.seaBand && scrollY + offset - s.start < surf.seaBottom) return "sea";
  return s?.el.dataset.theme ?? "light";
}

/** NOAA: pressure rises by one atmosphere every 10.06 m of seawater. */
export const atmospheresAt = (metres: number) => 1 + metres / 10.06;
