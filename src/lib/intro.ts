"use client";

/** One-shot signal: the preloader has lifted (or was skipped), play entrances. */
let fired = false;
const waiting = new Set<() => void>();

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
