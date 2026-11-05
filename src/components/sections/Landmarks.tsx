import { Suspense, type ReactNode } from "react";
import { landmarks, type Landmark } from "@/content/copy";
import {
  DiverSticker,
  MountainSticker,
  SnailfishSticker,
  SubSticker,
  WhaleSticker,
  WreckSticker,
} from "../stickers/shapes";

const ICON: Record<Landmark["icon"], ReactNode> = {
  diver: <DiverSticker />,
  whale: <WhaleSticker />,
  wreck: <WreckSticker />,
  snailfish: <SnailfishSticker />,
  mountain: <MountainSticker />,
  sub: <SubSticker />,
};

/**
 * Which edge each landmark hangs from, chosen to stay clear of each zone's copy.
 * Right-hand cards keep a lane free for the cup companion in the corner.
 */
const SIDE: Record<number, "left" | "right"> = {
  40: "right",
  332: "left",
  2992: "right",
  3800: "right",
};

const fmt = new Intl.NumberFormat("en-US");

/**
 * Marginalia pinned at true depth. A zone maps its depth range linearly over
 * its height and the gauge reads the middle of the screen, so a note placed
 * at the same fraction crosses mid-screen exactly when the gauge shows it.
 */
export function Landmarks({ from, to }: { from: number; to: number }) {
  const items = landmarks.filter((l) => l.m >= from && l.m <= to);
  // Its own Suspense boundary: hydrated as a separate, short task.
  return (
    <Suspense fallback={null}>
      <div className="pointer-events-none absolute inset-0 z-30">
        {items.map((l) => {
          const right = (SIDE[l.m] ?? "right") === "right";
          const pct = ((l.m - from) / (to - from)) * 100;
          // Centre the card on its depth, except at the zone's edges where it would be clipped.
          const anchor = pct > 90 ? "-translate-y-full" : pct < 8 ? "translate-y-0" : "-translate-y-1/2";
          return (
            <div key={l.m}>
              {/* Desktop: the full card hangs at its depth. */}
              <aside
                aria-label={`${fmt.format(l.m)} metres: ${l.title}`}
                className={`landmark pointer-events-auto absolute hidden w-[min(20rem,68vw)] md:flex ${anchor} items-center gap-3 ${
                  right
                    ? "right-[var(--gutter)] flex-row-reverse text-right md:right-[calc(var(--gutter)+5.5rem)]"
                    : "left-[var(--gutter)] lg:left-[calc(var(--gutter)+9.5rem)]"
                }`}
                style={{ top: `${pct.toFixed(3)}%` }}
                data-fade=""
              >
                <span className="landmark-icon w-11 shrink-0 md:w-14">{ICON[l.icon]}</span>
                <div className="landmark-card flex flex-col gap-1 rounded-2xl px-4 py-3">
                  <p className="mono flex items-center gap-2 opacity-80 [.flex-row-reverse_&]:justify-end">
                    <span className="inline-block h-px w-6 bg-current opacity-60" />
                    {fmt.format(l.m)} m
                  </p>
                  <p className="display text-[1.25rem] leading-tight md:text-[1.4rem]">{l.title}</p>
                  <p className="text-[0.85rem] leading-snug opacity-75">{l.note}</p>
                </div>
              </aside>
              {/* Phones: a small marker on the edge that opens when tapped. */}
              <details
                className={`landmark landmark-chip pointer-events-auto absolute right-2 md:hidden ${anchor}`}
                style={{ top: `${pct.toFixed(3)}%` }}
              >
                <summary className="flex cursor-pointer list-none flex-col items-center gap-1">
                  <span className="landmark-icon w-9">{ICON[l.icon]}</span>
                  <span className="mono text-[0.6rem]">{fmt.format(l.m)} m</span>
                  <span className="sr-only">{l.title}</span>
                </summary>
                <div className="landmark-card absolute right-full top-0 mr-2 w-[min(15rem,70vw)] rounded-2xl px-4 py-3">
                  <p className="display text-[1.15rem] leading-tight">{l.title}</p>
                  <p className="mt-1 text-[0.85rem] leading-snug opacity-80">{l.note}</p>
                </div>
              </details>
            </div>
          );
        })}
      </div>
    </Suspense>
  );
}
