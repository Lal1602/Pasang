"use client";

/**
 * Cooperative full-site image preloader & decoded bitmap cache for Nº 01 · Pasang.
 * - Preloads above-the-fold hero & collectible plates FIRST (priority tier), then
 *   batches all 8 reef & midnight-zone creature sprites with 1-frame rAF yields so
 *   the 60 FPS rising-tide splashscreen never stutters or freezes.
 * - Runs `img.decode()` during the splashscreen and retains strong references in
 *   `decodedCache` so diving from 0 m to Challenger Deep (10,935 m) has zero pop-in.
 */

export const PASANG_HERO_ASSETS = [
  "/assets/hero/sea-fog.jpg",
  "/assets/stickers/buoy.png",
  "/assets/stickers/foam-cup.png",
  "/assets/stickers/mountain.png",
] as const;

export const PASANG_CREATURE_ASSETS = [
  "/assets/creatures/reef-fish.png",
  "/assets/creatures/angler.png",
  "/assets/creatures/atolla.png",
  "/assets/creatures/gulper.png",
  "/assets/creatures/loosejaw.png",
  "/assets/creatures/siphonophore.png",
  "/assets/creatures/xenophyophore.png",
  "/assets/creatures/amphipod.png",
] as const;

export const PASANG_ALL_ASSETS = [
  ...PASANG_HERO_ASSETS,
  ...PASANG_CREATURE_ASSETS,
] as const;

export interface PasangPreloadSnapshot {
  loaded: number;
  total: number;
  heroLoaded: number;
  heroTotal: number;
  done: boolean;
}

const imageInstances = new Map<string, HTMLImageElement>();
const decodedCache = new Map<string, HTMLImageElement>();
const inflight = new Map<string, Promise<HTMLImageElement | null>>();
const listeners = new Set<(snap: PasangPreloadSnapshot) => void>();

const state: PasangPreloadSnapshot = {
  loaded: 0,
  total: PASANG_ALL_ASSETS.length,
  heroLoaded: 0,
  heroTotal: PASANG_HERO_ASSETS.length,
  done: false,
};

let started = false;
const heroSet = new Set<string>(PASANG_HERO_ASSETS);
const countedSet = new Set<string>();

function emit() {
  const copy: PasangPreloadSnapshot = { ...state };
  listeners.forEach((cb) => cb(copy));
}

function markCounted(src: string) {
  if (countedSet.has(src)) return;
  countedSet.add(src);
  state.loaded = countedSet.size;
  if (heroSet.has(src)) {
    state.heroLoaded += 1;
  }
  if (state.loaded >= state.total) {
    state.done = true;
  }
  emit();
}

function yieldFrame(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
}

/**
 * Returns the single shared HTMLImageElement instance for `src`, creating it and
 * starting the network fetch immediately if it does not exist yet. Callers holding
 * the returned reference (e.g. creature sprites) will see `complete && naturalWidth > 0`
 * on the exact same instance as soon as the splashscreen finishes decoding it.
 */
export function getOrCreatePasangImage(src: string): HTMLImageElement | null {
  if (typeof window === "undefined") return null;
  let img = imageInstances.get(src);
  if (!img) {
    img = new window.Image();
    img.decoding = "async";
    img.src = src;
    imageInstances.set(src, img);
  }
  return img;
}

/**
 * Loads and decodes a single Pasang image asset once, caching the shared HTMLImageElement.
 * Protected by a 5.5 s timeout ceiling so slow/broken networks never trap the visitor.
 */
export function loadAndDecodePasangAsset(src: string): Promise<HTMLImageElement | null> {
  const existing = decodedCache.get(src);
  if (existing) {
    markCounted(src);
    return Promise.resolve(existing);
  }

  const pending = inflight.get(src);
  if (pending) return pending;

  const task = new Promise<HTMLImageElement | null>((resolve) => {
    const img = getOrCreatePasangImage(src);
    if (!img) {
      resolve(null);
      return;
    }

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (ok && img.naturalWidth > 0) {
        decodedCache.set(src, img);
      }
      markCounted(src);
      resolve(ok && img.naturalWidth > 0 ? img : null);
    };

    const timer = window.setTimeout(() => finish(false), 5500);

    const decodeAndFinish = () => {
      if (typeof img.decode === "function") {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(true));
      } else {
        finish(true);
      }
    };

    if (img.complete) {
      if (img.naturalWidth > 0) {
        decodeAndFinish();
      } else {
        finish(false);
      }
      return;
    }

    img.addEventListener("load", decodeAndFinish, { once: true });
    img.addEventListener("error", () => finish(false), { once: true });
  });

  inflight.set(src, task);
  return task;
}

/** Synchronous lookup for an already pre-decoded Pasang asset. */
export function getPreloadedPasangAsset(src: string): HTMLImageElement | null {
  return decodedCache.get(src) ?? null;
}

/**
 * Starts the cooperative two-tier preload sequence:
 * 1) Hero sea-fog & sticker plates (parallel).
 * 2) All 8 deep-sea & reef creature plates in batches of 3 with 1-frame rAF yields.
 */
export function startPasangPreload(): void {
  if (started || typeof window === "undefined") return;
  started = true;

  void (async () => {
    await Promise.all(PASANG_HERO_ASSETS.map((src) => loadAndDecodePasangAsset(src)));
    await yieldFrame();

    const batchSize = 3;
    for (let i = 0; i < PASANG_CREATURE_ASSETS.length; i += batchSize) {
      const slice = PASANG_CREATURE_ASSETS.slice(i, i + batchSize);
      await Promise.all(slice.map((src) => loadAndDecodePasangAsset(src)));
      await yieldFrame();
    }

    if (!state.done) {
      state.loaded = state.total;
      state.heroLoaded = state.heroTotal;
      state.done = true;
      emit();
    }
  })();
}

export function getPasangPreloadSnapshot(): PasangPreloadSnapshot {
  return { ...state };
}

export function onPasangPreloadProgress(cb: (snap: PasangPreloadSnapshot) => void): () => void {
  listeners.add(cb);
  cb({ ...state });
  return () => {
    listeners.delete(cb);
  };
}
