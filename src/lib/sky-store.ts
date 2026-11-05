"use client";

import { useSyncExternalStore } from "react";
import { moonInfo, type MoonInfo } from "./moon";
import { skyAt, type Sky } from "./sky";
import { tideInfo, type TideInfo } from "./tide";

/**
 * The page's single source of "now". Real time by default, `?t=2026-10-30T21:00`
 * to pin a moment for QA, plus a scrub offset owned by the time dial.
 */
export type SkySnapshot = {
  ms: number;
  hours: number;
  moon: MoonInfo;
  tide: TideInfo;
  sky: Sky;
  offsetMs: number;
};

const listeners = new Set<() => void>();
let override: { at: number; loadedAt: number } | null = null;
let offsetMs = 0;
let snapshot: SkySnapshot | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
let initialised = false;

function init() {
  if (initialised || typeof window === "undefined") return;
  initialised = true;
  const t = new URLSearchParams(window.location.search).get("t");
  const parsed = t ? Date.parse(t) : NaN;
  if (!Number.isNaN(parsed)) override = { at: parsed, loadedAt: Date.now() };
}

function compute(): SkySnapshot {
  const base = override ? override.at + (Date.now() - override.loadedAt) : Date.now();
  const ms = base + offsetMs;
  const d = new Date(ms);
  const hours = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  const moon = moonInfo(ms);
  return { ms, hours, moon, tide: tideInfo(ms), sky: skyAt(hours, moon.phase), offsetMs };
}

function emit() {
  snapshot = compute();
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  init();
  listeners.add(listener);
  if (!timer) timer = setInterval(emit, 30_000);
  return () => {
    listeners.delete(listener);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

export function getSky(): SkySnapshot {
  init();
  if (!snapshot) snapshot = compute();
  return snapshot;
}

let frame = 0;

/** Scrubbing can fire faster than frames; coalesce to one update per frame. */
export function setSkyOffset(ms: number) {
  offsetMs = ms;
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    emit();
  });
}

export const getSkyOffset = () => offsetMs;

/** React access. Server render (and hydration) see `null`, so render placeholders. */
export function useSky() {
  return useSyncExternalStore(subscribe, getSky, () => null);
}

export const subscribeSky = subscribe;

export function formatClock(ms: number) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
