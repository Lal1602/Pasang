"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import { creatures, shore } from "@/content/copy";
import { env, initEnv } from "@/lib/env";
import {
  AnemoneSticker,
  CrabSticker,
  LimpetSticker,
  SnailSticker,
  StarSticker,
  UrchinSticker,
} from "../../stickers/shapes";
import { Sticker } from "../../stickers/Sticker";

const ART = {
  star: <StarSticker />,
  anemone: <AnemoneSticker />,
  crab: <CrabSticker />,
  limpet: <LimpetSticker />,
  urchin: <UrchinSticker />,
  snail: <SnailSticker />,
} as const;

const PLACES: { left: string; top: string; rotate: number; size: string }[] = [
  { left: "8%", top: "16%", rotate: -12, size: "clamp(4.4rem,8vw,6.8rem)" },
  { left: "34%", top: "48%", rotate: 8, size: "clamp(4.6rem,8.5vw,7.2rem)" },
  { left: "62%", top: "12%", rotate: -4, size: "clamp(4.4rem,8vw,6.6rem)" },
  { left: "78%", top: "52%", rotate: 16, size: "clamp(3.6rem,6.5vw,5.6rem)" },
  { left: "14%", top: "62%", rotate: 10, size: "clamp(3.8rem,7vw,6rem)" },
  { left: "50%", top: "8%", rotate: -18, size: "clamp(3.4rem,6vw,5.2rem)" },
];

const RINGS = 6;

/**
 * A pool of drag-and-throw creature stickers. Tap one to turn it into a field
 * note; tap the water for a ripple.
 */
export function TidePool() {
  const pool = useRef<HTMLDivElement>(null);
  const rings = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const creature = creatures.find((c) => c.id === active);

  useEffect(() => {
    initEnv();
    const el = pool.current;
    const r = rings.current;
    if (!el || !r) return;
    let next = 0;
    const onTap = (e: Event) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>("[data-creature]")?.dataset.creature;
      if (id) setActive((cur) => (cur === id ? null : id));
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("[data-sticker], [data-card]")) return;
      const box = el.getBoundingClientRect();
      const ring = r.children[next] as HTMLElement;
      next = (next + 1) % RINGS;
      gsap.killTweensOf(ring);
      gsap.fromTo(
        ring,
        { x: e.clientX - box.left, y: e.clientY - box.top, scale: 0.1, opacity: 0.9 },
        { scale: 1, opacity: 0, duration: env.reduced ? 0.01 : 1.6, ease: "power2.out" },
      );
    };
    el.addEventListener("sticker:tap", onTap);
    el.addEventListener("pointerdown", onDown);
    return () => {
      el.removeEventListener("sticker:tap", onTap);
      el.removeEventListener("pointerdown", onDown);
    };
  }, []);

  useEffect(() => {
    const c = card.current;
    if (!c || !active) return;
    gsap.fromTo(c, { y: 24, rotate: -3, autoAlpha: 0 }, { y: 0, rotate: 0, autoAlpha: 1, duration: 0.7, ease: "expo.out" });
  }, [active]);

  return (
    <div className="flex flex-col gap-4" data-fade="" data-pool="">
      <div className="flex items-baseline justify-between">
        <h3 className="display text-[clamp(1.6rem,1.2rem+1.4vw,2.4rem)]">{shore.poolTitle}</h3>
        <p className="mono opacity-70">{shore.poolHint}</p>
      </div>
      <div
        ref={pool}
        className="tide-pool relative h-[clamp(22rem,58vh,34rem)] overflow-hidden"
        data-sticker-bounds=""
        data-cursor-hint="Ripple"
      >
        <div className="tide-pool-light pointer-events-none absolute inset-0" aria-hidden="true" />
        <div ref={rings} className="pointer-events-none absolute inset-0" aria-hidden="true">
          {Array.from({ length: RINGS }, (_, i) => (
            <div key={i} className="pool-ring" />
          ))}
        </div>
        {creatures.map((c, i) => {
          const p = PLACES[i];
          return (
            <Sticker
              key={c.id}
              className=""
              size={p.size}
              rotate={p.rotate}
              bob={4 + (i % 3)}
              bobDelay={i * 0.4}
              style={{ left: p.left, top: p.top }}
              data={{ creature: c.id }}
            >
              {ART[c.id as keyof typeof ART]}
            </Sticker>
          );
        })}

        {creature ? (
          <div
            ref={card}
            data-card=""
            role="dialog"
            aria-label={creature.name}
            className="absolute bottom-4 left-4 right-4 z-30 max-w-sm rounded-2xl bg-[var(--color-shell)] p-5 text-[var(--color-ink)] shadow-[6px_8px_0_rgba(11,28,36,0.18)] sm:right-auto"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="mono opacity-70">Field note · {creature.latin}</p>
                <p className="display mt-1 text-[1.8rem] leading-none">{creature.name}</p>
              </div>
              <button type="button" onClick={() => setActive(null)} className="mono rounded-full border border-current/25 px-3 py-1" aria-label="Close note">
                ✕
              </button>
            </div>
            <p className="mt-3 leading-snug text-[var(--color-ink-soft)]">{creature.note}</p>
          </div>
        ) : null}
      </div>
      <ul className="flex flex-wrap gap-2" aria-label="Field notes">
        {creatures.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              aria-pressed={active === c.id}
              onClick={() => setActive((cur) => (cur === c.id ? null : c.id))}
              className="mono rounded-full border border-[var(--color-ink)]/20 px-3 py-1.5 transition-colors aria-pressed:bg-[var(--color-ink)] aria-pressed:text-[var(--color-shell)]"
            >
              {c.name}
            </button>
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">
        {creature ? `${creature.name}: ${creature.note}` : ""}
      </p>
    </div>
  );
}
