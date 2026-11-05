"use client";

import { useSyncExternalStore } from "react";

/**
 * The visitor's signed foam cup. The name is a per-browser convenience kept in
 * localStorage (and tolerates storage being unavailable).
 */
const KEY = "pasang:cup";
const listeners = new Set<() => void>();
let name: string | null = null;
let loaded = false;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    name = window.localStorage.getItem(KEY);
  } catch {}
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function setCupName(value: string) {
  load();
  name = value.replace(/\s+/g, " ").trim().slice(0, 18) || null;
  try {
    if (name) window.localStorage.setItem(KEY, name);
    else window.localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

export function useCupName() {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return name;
    },
    () => null,
  );
}

/** Illustrative shrink: quick at first, settling near a third by the bottom. */
export const cupScale = (metres: number) => 0.36 + 0.64 * Math.exp(-metres / 2600);
