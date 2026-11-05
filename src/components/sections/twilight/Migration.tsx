"use client";

import { twilight } from "@/content/copy";
import { useSky } from "@/lib/sky-store";
import { FishSticker, JellySticker } from "../../stickers/shapes";
import { Sticker } from "../../stickers/Sticker";

/**
 * The deep scattering layer follows the visitor's clock: after dark these
 * creatures sit high in the section ("up near the surface"), by day they
 * hang low. Scrubbing the hero's time dial moves them too.
 */
export function Migration() {
  const sky = useSky();
  const night = sky ? sky.sky.daylight < 0.5 : false;
  const lift = night ? "-34vh" : "0vh";
  // Kept to the open water above the echogram, by day and (lifted) by night.
  // Phones have no open water beside the copy, so the echogram tells it there.
  const items = [
    { left: "5%", top: "24%", size: "clamp(4.5rem,8vw,7rem)", rotate: -10, delay: 0, art: <JellySticker />, cls: "hidden md:block" },
    { left: "17%", top: "37%", size: "clamp(3.4rem,5vw,4.6rem)", rotate: 6, delay: 0.3, art: <FishSticker tone="#DCEBE6" />, cls: "hidden md:block" },
    { left: "89%", top: "33%", size: "clamp(3rem,4.5vw,4rem)", rotate: -20, delay: 0.45, art: <JellySticker />, cls: "hidden md:block" },
  ];
  return (
    <>
      <p className="mono flex items-center gap-3" aria-live="polite">
        <span className="inline-block size-1.5 rounded-full bg-[var(--color-coral)]" />
        {sky ? (night ? twilight.nightLine : twilight.dayLine) : " "}
      </p>
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {items.map((it, i) => (
          <div
            key={i}
            className="migrator pointer-events-none absolute inset-0"
            style={{ transform: `translate3d(0, ${lift}, 0)`, transitionDelay: `${it.delay}s` }}
          >
            <Sticker className={`pointer-events-auto ${it.cls}`} size={it.size} rotate={it.rotate} bob={5 + i} bobDelay={i * 0.7} style={{ left: it.left, top: it.top }}>
              {it.art}
            </Sticker>
          </div>
        ))}
      </div>
    </>
  );
}
