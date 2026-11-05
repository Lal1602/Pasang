"use client";

import { gsap } from "gsap";
import { useRef, useState } from "react";
import { ret, site } from "@/content/copy";
import { env } from "@/lib/env";
import { scrollToTarget } from "@/lib/scroll";
import { formatClock, useSky } from "@/lib/sky-store";
import { Magnetic } from "../../ui/Magnetic";
import { WaveText } from "../../ui/text";

/** "The tide turns at 03:42." — the next high or low water, live. */
export function NextTurn() {
  const sky = useSky();
  return (
    <span className="tabular-nums text-[var(--color-sun)]">{sky ? formatClock(sky.tide.nextTurn) : "--:--"}</span>
  );
}

export function ReturnActions() {
  const [copied, setCopied] = useState(false);
  const burst = useRef<HTMLDivElement>(null);

  const surface = () => {
    const b = burst.current;
    if (b && !env.reduced) {
      const dots = Array.from(b.children) as HTMLElement[];
      gsap.fromTo(
        dots,
        { y: 0, x: 0, opacity: 0.9, scale: 0.4 },
        {
          y: () => -window.innerHeight * (0.5 + Math.random() * 0.6),
          x: () => (Math.random() - 0.5) * 160,
          scale: () => 0.6 + Math.random(),
          opacity: 0,
          duration: () => 1.4 + Math.random() * 0.8,
          ease: "power1.in",
          stagger: 0.03,
        },
      );
    }
    scrollToTarget(0, { duration: 4.2 });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Magnetic>
        <button
          type="button"
          onClick={surface}
          className="wave-host relative flex h-14 items-center gap-3 rounded-full bg-[var(--color-shell)] px-7 text-[var(--color-ink)]"
          data-cursor="Rise"
        >
          <span className="mono">
            <WaveText text={ret.surface} />
          </span>
          <span aria-hidden="true">↑</span>
          <div ref={burst} className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
              <span key={i} className="dive-bubble absolute size-3 rounded-full opacity-0" />
            ))}
          </div>
        </button>
      </Magnetic>
      <Magnetic strength={0.25}>
        <button
          type="button"
          onClick={copy}
          className="wave-host flex h-14 items-center gap-3 rounded-full border border-[var(--color-shell)]/30 px-7"
          data-cursor="Copy"
        >
          <span className="mono">
            <WaveText text={copied ? "Copied" : ret.copy} />
          </span>
          <span className="hidden opacity-70 sm:inline">{site.email}</span>
        </button>
      </Magnetic>
      <p className="mono basis-full text-[var(--color-seaglass)]" role="status" aria-live="polite">
        {copied ? ret.copied : " "}
      </p>
    </div>
  );
}
