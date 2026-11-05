import { Suspense } from "react";
import { pull, zones } from "@/content/copy";
import { ShellSticker, WaveSticker } from "../stickers/shapes";
import { Sticker } from "../stickers/Sticker";
import { Lines, Reveal, ZoneLabel } from "../ui/text";
import { WaveDivider } from "../ui/WaveDivider";
import { Orbit } from "./pull/Orbit";

/** 02 · Tarikan — why the water moves, with a moon you can drag. */
export function Pull() {
  const z = zones[1];
  return (
    <section
      id="pull"
      className="zone relative bg-[var(--color-paper)] pb-[clamp(5rem,12vw,10rem)] pt-[clamp(5rem,10vw,9rem)] text-[var(--color-ink)]"
      suppressHydrationWarning
      data-depth-from="0"
      data-depth-to="0"
      data-zone={z.id_name}
      data-zone-en={z.en}
      data-theme="light"
    >
      <WaveDivider fill="var(--color-paper)" foam="rgba(247,241,232,.9)" className="bottom-full" />
      <div className="wrap grid-12 gap-y-14">
        <div className="col-span-12 flex flex-col gap-8 lg:col-span-5 lg:col-start-2">
          <ZoneLabel index={2} id={z.id_name} en={z.en} depth={z.depth} />
          <p className="mono opacity-70">{pull.kicker}</p>
          <div className="relative">
            <Lines lines={pull.title} className="display text-[clamp(2.6rem,1.6rem+4.2vw,5.6rem)]" />
            <Sticker className="-right-2 -top-10 md:right-6" size="clamp(3.6rem,6vw,5.5rem)" rotate={14}>
              <WaveSticker />
            </Sticker>
          </div>
          <div className="flex max-w-[34rem] flex-col gap-5 text-[1.02rem] leading-relaxed text-[var(--color-ink-soft)]">
            {pull.body.map((p) => (
              <Reveal key={p.slice(0, 16)}>{p}</Reveal>
            ))}
          </div>
          <ul className="mono flex flex-wrap gap-x-6 gap-y-2" data-fade="">
            <li className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[var(--color-sun)]" /> Sun ≈ ½ the pull
            </li>
            <li className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[var(--color-deep)]" /> Moon
            </li>
            <li className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[var(--color-seaglass)]" /> Ocean bulges
            </li>
          </ul>
        </div>
        <div className="relative col-span-12 lg:col-span-6 lg:col-start-7" data-fade="">
          <Suspense fallback={null}>
            <Orbit />
          </Suspense>
          <Sticker className="-top-4 right-2 md:right-8" size="clamp(3.8rem,6vw,5.5rem)" rotate={-10} bob={5}>
            <ShellSticker />
          </Sticker>
        </div>
      </div>
    </section>
  );
}
