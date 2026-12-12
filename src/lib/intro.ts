"use client";

/** One-shot signal: the preloader has lifted (or was skipped), play entrances. */
let fired = false;
const waiting = new Set<() => void>();

/** Readiness signal from HeroTitle so Preloader never lifts before the hero is mounted and measured. */
let heroReady = false;
const heroWaiting = new Set<() => void>();

export function onIntro(cb: () => void) {
  if (fired) {
    cb();
    return () => {};
  }
  waiting.add(cb);
  return () => waiting.delete(cb);
}

export function fireIntro() {
  if (fired) return;
  fired = true;
  document.documentElement.setAttribute("data-intro", "");
  waiting.forEach((cb) => cb());
  waiting.clear();
}

export function markHeroReady() {
  if (heroReady) return;
  heroReady = true;
  heroWaiting.forEach((cb) => cb());
  heroWaiting.clear();
}

export function onHeroReady(cb: () => void) {
  if (heroReady) {
    cb();
    return () => {};
  }
  heroWaiting.add(cb);
  return () => heroWaiting.delete(cb);
}
