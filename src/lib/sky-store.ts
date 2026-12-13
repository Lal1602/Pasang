"use client";

import { gsap } from "gsap";
import { useSyncExternalStore } from "react";
import { moonInfo, type MoonInfo } from "./moon";
import { skyAt, type Sky } from "./sky";
import { tideInfo, type TideInfo } from "./tide";

/**
 * The page's single source of "now". Real time by default, `?t=2026-10-30T21:00`
 * to pin a moment for QA, plus a scrub offset shared by the astrolabe, presets
 * and time dial.
 */
export type SkySnapshot = {
  ms: number;
  hours: number;
  moon: MoonInfo;
  tide: TideInfo;
  sky: Sky;
  offsetMs: number;
};

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

const listeners = new Set<() => void>();
let override: { at: number; loadedAt: number } | null = null;
let offsetMs = 0;
let snapshot: SkySnapshot | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
let initialised = false;
let activeTween: gsap.core.Tween | null = null;

function init() {
  if (initialised || typeof window === "undefined") return;
  initialised = true;
  const t = new URLSearchParams(window.location.search).get("t");
  const parsed = t ? Date.parse(t) : NaN;
  if (!Number.isNaN(parsed)) override = { at: parsed, loadedAt: Date.now() };
}

function baseNowMs() {
  return override ? override.at + (Date.now() - override.loadedAt) : Date.now();
}

function compute(): SkySnapshot {
  const base = baseNowMs();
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

/** Cancel any in-flight preset/return tween (e.g. when the user starts dragging). */
export function cancelSkyTween() {
  if (activeTween) {
    activeTween.kill();
    activeTween = null;
  }
}

/** Scrubbing can fire faster than frames; coalesce to one update per frame. */
export function setSkyOffset(ms: number) {
  offsetMs = Math.max(-DAY_MS, Math.min(DAY_MS, ms));
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    emit();
  });
}

/** Compute the offset (ms) needed to land on a target local hour (0…24) nearest to live time. */
export function offsetForHour(targetHour: number) {
  init();
  const base = new Date(baseNowMs());
  const baseHour = base.getHours() + base.getMinutes() / 60 + base.getSeconds() / 3600;
  let diff = targetHour - baseHour;
  if (diff > 12) diff -= 24;
  if (diff < -12) diff += 24;
  return diff * HOUR_MS;
}

/** Smoothly animate the sky clock to a target offset (ms). */
export function animateSkyOffset(targetMs: number, duration = 1.35) {
  cancelSkyTween();
  const clamped = Math.max(-DAY_MS, Math.min(DAY_MS, targetMs));
  if (duration <= 0) {
    setSkyOffset(clamped);
    return;
  }
  const proxy = { v: offsetMs };
  activeTween = gsap.to(proxy, {
    v: clamped,
    duration,
    ease: "power3.inOut",
    onUpdate: () => setSkyOffset(proxy.v),
    onComplete: () => {
      activeTween = null;
      setSkyOffset(clamped);
    },
  });
}

/** Smoothly animate the sky to a specific hour of the day (e.g. 5.95 for Dawn). */
export function animateSkyToHour(targetHour: number, duration = 1.35) {
  animateSkyOffset(offsetForHour(targetHour), duration);
}

/** Smoothly return the sky to the visitor's real local time. */
export function animateSkyToNow(duration = 1.2) {
  animateSkyOffset(0, duration);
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
