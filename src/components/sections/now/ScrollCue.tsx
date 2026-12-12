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
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative buoy cue sized by wrapper */}
      <img
        src="/assets/stickers/buoy.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="buoy h-12 w-9 select-none object-contain"
      />
      <span className="mono whitespace-nowrap opacity-80 transition-opacity group-hover:opacity-100">{label}</span>
    </button>
  );
}
