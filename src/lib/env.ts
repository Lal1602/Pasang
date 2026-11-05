"use client";

export type Tier = "high" | "mid" | "low";

/**
 * Device capabilities, read once on the client. Everything expensive scales
 * from `tier`; everything that moves on its own checks `reduced`.
 * QA overrides: `?q=low|mid|high`, `?motion=reduce`.
 */
export const env = {
  ready: false,
  tier: "high" as Tier,
  reduced: false,
  /** Mouse/trackpad with hover. Drives the custom cursor and hover-only effects. */
  fine: false,
};

export function initEnv() {
  if (env.ready || typeof window === "undefined") return env;
  const params = new URLSearchParams(window.location.search);
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  env.reduced =
    params.get("motion") === "reduce" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  env.fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory ?? 4;
  let tier: Tier = "high";
  if (nav.connection?.saveData || memory <= 2 || (cores <= 4 && memory <= 4)) tier = "low";
  else if (!env.fine || cores <= 6) tier = "mid";
  const forced = params.get("q");
  if (forced === "low" || forced === "mid" || forced === "high") tier = forced;
  env.tier = tier;
  env.ready = true;

  const root = document.documentElement;
  root.dataset.tier = tier;
  if (env.reduced) root.dataset.motion = "reduce";
  if (env.fine) root.dataset.pointer = "fine";
  return env;
}

/** Pick a value per tier. */
export const byTier = <T,>(high: T, mid: T, low: T): T =>
  env.tier === "high" ? high : env.tier === "mid" ? mid : low;
