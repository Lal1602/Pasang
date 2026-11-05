"use client";

import { scrollToTarget } from "@/lib/scroll";

/** A little buoy bobbing at the bottom of the hero. */
export function ScrollCue({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => scrollToTarget("#pull", { duration: 1.8 })}
      className="group flex flex-col items-center gap-2"
      data-cursor="Dive"
    >
      <svg viewBox="0 0 40 56" className="buoy h-12 w-9" aria-hidden="true">
        <path d="M20 2 V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M8 30 Q8 12 20 12 Q32 12 32 30 Z" fill="var(--color-coral)" />
        <rect x="8" y="26" width="24" height="6" fill="var(--color-shell)" />
        <path d="M4 34 H36 L32 42 H8 Z" fill="var(--color-coral)" />
        <path d="M2 48 q4.5-5 9 0 t9 0 9 0 9 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
      </svg>
      <span className="mono whitespace-nowrap opacity-80 transition-opacity group-hover:opacity-100">{label}</span>
    </button>
  );
}
